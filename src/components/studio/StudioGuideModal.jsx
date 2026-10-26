import React, { useState } from 'react';
import { 
    X, 
    BookOpen, 
    FileSpreadsheet, 
    FileText, 
    GitFork, 
    Copy, 
    Check, 
    Sparkles, 
    HelpCircle, 
    ExternalLink,
    Search,
    ChevronRight,
    Code,
    Languages
} from 'lucide-react';

export const StudioGuideModal = ({ isOpen, onClose, initialTab = 'content' }) => {
    const [activeTab, setActiveTab] = useState(initialTab); // 'content' | 'excel' | 'mdx'
    const [copiedSnippet, setCopiedSnippet] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    if (!isOpen) return null;

    const copyToClipboard = (text, label) => {
        navigator.clipboard.writeText(text);
        setCopiedSnippet(label || text);
        setTimeout(() => setCopiedSnippet(null), 2500);
    };

    return (
        <div 
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fade-in"
            onClick={onClose}
        >
            <div 
                className="bg-card text-card-foreground border border-border rounded-2xl sm:rounded-3xl max-w-4xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Header Modal */}
                <div className="px-5 py-4 border-b border-border/80 bg-muted/30 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold">
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">
                                Panduan Redaksi & Format Studio
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Pedoman standar penulisan naskah, simbol logat nahwu, tabel Excel, dan syarah MDX.
                            </p>
                        </div>
                    </div>

                    <button 
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Tutup (Esc)"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-1 px-4 sm:px-6 pt-3 border-b border-border/60 bg-card overflow-x-auto no-scrollbar shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveTab('content')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                            activeTab === 'content'
                                ? 'border-primary text-primary bg-primary/5'
                                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40'
                        }`}
                    >
                        <Languages className="w-4 h-4" />
                        <span>Simbol Logat & Pegon</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('excel')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                            activeTab === 'excel'
                                ? 'border-primary text-primary bg-primary/5'
                                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40'
                        }`}
                    >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Format Impor Excel (.xlsx)</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('mdx')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                            activeTab === 'mdx'
                                ? 'border-primary text-primary bg-primary/5'
                                : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40'
                        }`}
                    >
                        <Code className="w-4 h-4" />
                        <span>Format MDX & Diagram Mermaid</span>
                    </button>
                </div>

                {/* Modal Body / Konten Panduan */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-sm">
                    {/* ================= TAB 1: KONTEN, SIMBOL LOGAT, & PEGON ================= */}
                    {activeTab === 'content' && (
                        <div className="space-y-6">
                            {/* Intro Box */}
                            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 text-xs sm:text-sm text-foreground space-y-1">
                                <p className="font-bold flex items-center gap-1.5 text-primary">
                                    <Sparkles className="w-4 h-4" />
                                    Standarisasi Tarkib Nahwu & Makna Pegon
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Aplikasi mendukung perataan simbol nahwu tradisional ala pesantren (seperti Mubtada', Khabar, Fa'il, dll) baik di dalam teks Arab maupun terjemahan gandul.
                                </p>
                            </div>

                            {/* 1. Simbol Logat Internal */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">1</span>
                                    Simbol Logat Tersemat (Internal Tag)
                                </h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Gunakan format <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-primary font-bold">[simbol:posisi]</code> langsung di dalam kata teks Arab. Tag ini otomatis dihilangkan dari teks bacaan dan dirender melayang tepat pada morfem yang dimaksud.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-foreground">Di Depan Kata (Prefix)</span>
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard('وَ[د:br]صَلَّىٰ', 'prefix')}
                                                className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                {copiedSnippet === 'prefix' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                                <span>Salin</span>
                                            </button>
                                        </div>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">وَ[د:br]صَلَّىٰ</code>
                                        <p className="text-[11px] text-muted-foreground">Simbol <strong>د</strong> akan diletakkan di bawah kanan kata <strong>صَلَّىٰ</strong>.</p>
                                    </div>

                                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-foreground">Di Belakang Kata (Suffix)</span>
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard('الرَّحْمَنِ[ن:tr]', 'suffix')}
                                                className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                {copiedSnippet === 'suffix' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                                <span>Salin</span>
                                            </button>
                                        </div>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">الرَّحْمَنِ[ن:tr]</code>
                                        <p className="text-[11px] text-muted-foreground">Simbol <strong>ن</strong> (Na'at) diletakkan di pojok kanan atas kata.</p>
                                    </div>
                                </div>
                            </section>

                            {/* 2. Kode Posisi & Simbol Nahwu */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">2</span>
                                    Kode Posisi Penempatan
                                </h3>
                                <div className="border border-border rounded-xl overflow-hidden text-xs">
                                    <table className="w-full text-left divide-y divide-border">
                                        <thead className="bg-muted/50 font-bold text-muted-foreground">
                                            <tr>
                                                <th className="p-2.5">Kode Singkat</th>
                                                <th className="p-2.5">Posisi Lengkap</th>
                                                <th className="p-2.5">Keterangan</th>
                                                <th className="p-2.5">Contoh Rumuz Umum</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">tr</td>
                                                <td className="p-2.5">top-right</td>
                                                <td className="p-2.5">Pojok kanan atas</td>
                                                <td className="p-2.5 font-bold">م (Mubtada'), ن (Na'at)</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">tl</td>
                                                <td className="p-2.5">top-left</td>
                                                <td className="p-2.5">Pojok kiri atas</td>
                                                <td className="p-2.5 font-bold">خ (Khabar), فا (Fa'il)</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">br</td>
                                                <td className="p-2.5">bottom-right</td>
                                                <td className="p-2.5">Pojok kanan bawah</td>
                                                <td className="p-2.5 font-bold">د (Do'a), مـ (Maf'ul)</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">bl</td>
                                                <td className="p-2.5">bottom-left</td>
                                                <td className="p-2.5">Pojok kiri bawah</td>
                                                <td className="p-2.5 font-bold">ح (Hal), ظ (Zharf)</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </section>

                            {/* 3. Makna Pegon & Tanda Kurung Siku */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">3</span>
                                    Makna Kurung Siku & Rumuz Pegon
                                </h3>
                                <div className="space-y-2 text-xs">
                                    <p className="text-muted-foreground leading-relaxed">
                                        Gunakan tanda kurung siku <code className="px-1.5 py-0.5 rounded bg-muted font-bold text-primary">[kata]</code> untuk kata rujukan makna seperti <em>[utawi]</em>, <em>[ari]</em>, <em>[kelawan]</em>, <em>[adapun]</em>. Kata di dalam kurung siku akan otomatis ditampilkan dalam format sorot gaya rumuz tradisional.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                                        <div className="p-3 rounded-xl border border-border bg-card">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase">Pegon Jawa</p>
                                            <p className="font-mono text-primary font-bold mt-1">[أوتوي] كِتَابُ</p>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">[utawi] kitab</p>
                                        </div>
                                        <div className="p-3 rounded-xl border border-border bg-card">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase">Pegon Sunda</p>
                                            <p className="font-mono text-primary font-bold mt-1">[أري] إيي</p>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">[ari] ieu</p>
                                        </div>
                                        <div className="p-3 rounded-xl border border-border bg-card">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase">Pegon Indonesia</p>
                                            <p className="font-mono text-primary font-bold mt-1">[أداڤون] كتاب</p>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">[adapun] kitab</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* 4. Simbol Logat Mikro dalam Makna Pegon */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">4</span>
                                    Simbol Logat Mikro dalam Teks Pegon
                                </h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Selain simbol mengapung utama di teks Arab, Anda dapat menyematkan <strong>simbol logat mikro</strong> langsung di dalam teks makna Pegon dengan kurung kurawal <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-primary font-bold">&#123;simbol:posisi&#125;</code>. Simbol mikro ini otomatis melayang proporsional di atas/bawah kata Pegon.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-foreground">Mendahului Kata (Leading)</span>
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard('{م:tr}[أوتوي]', 'mikro-leading')}
                                                className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                {copiedSnippet === 'mikro-leading' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                                <span>Salin</span>
                                            </button>
                                        </div>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">{'{م:tr}[أوتوي] كِتَابُ'}</code>
                                        <p className="text-[11px] text-muted-foreground">Simbol <strong>م</strong> melayang di kanan atas (top-right) kata makna <strong>[أوتوي]</strong>.</p>
                                    </div>

                                    <div className="p-3 rounded-xl border border-border bg-card space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-foreground">Menempel di Belakang (Trailing)</span>
                                            <button
                                                type="button"
                                                onClick={() => copyToClipboard('مَرْفُوعٌ{نف:bl}', 'mikro-trailing')}
                                                className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                                {copiedSnippet === 'mikro-trailing' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                                <span>Salin</span>
                                            </button>
                                        </div>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">{'مَرْفُوعٌ{نف:bl}'}</code>
                                        <p className="text-[11px] text-muted-foreground">Simbol <strong>نف</strong> (Na'ibul Fa'il) melayang di kiri bawah (bottom-left) kata.</p>
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl border border-dashed border-border bg-muted/20 space-y-2 text-xs">
                                    <p className="font-bold text-foreground flex items-center gap-1.5">
                                        <span>💡</span>
                                        <span>Aturan & Shorthand Penulisan Simbol Mikro:</span>
                                    </p>
                                    <ul className="list-disc list-inside space-y-1 text-muted-foreground text-[11px] leading-relaxed">
                                        <li><strong>Format Superscript (Atas):</strong> Gunakan shorthand <code className="font-mono text-primary">{'{م:sup}'}</code>, tag HTML <code className="font-mono text-primary">&lt;sup&gt;م&lt;/sup&gt;</code>, atau format markdown <code className="font-mono text-primary">^م^</code>.</li>
                                        <li><strong>Format Subscript (Bawah):</strong> Gunakan shorthand <code className="font-mono text-primary">{'{م:sub}'}</code>, tag HTML <code className="font-mono text-primary">&lt;sub&gt;م&lt;/sub&gt;</code>, atau format markdown <code className="font-mono text-primary">~م~</code>.</li>
                                        <li><strong>Kode Posisi Mengapung:</strong> Gunakan shorthand <code className="font-mono text-primary">tr</code> (kanan atas), <code className="font-mono text-primary">tl</code> (kiri atas), <code className="font-mono text-primary">br</code> (kanan bawah), <code className="font-mono text-primary">bl</code> (kiri bawah), <code className="font-mono text-primary">top</code>, atau <code className="font-mono text-primary">bottom</code>.</li>
                                        <li><strong>Multi-Simbol:</strong> Pisahkan dengan koma atau titik koma, contoh: <code className="font-mono text-primary">{'{م:sup, نف:sub}'}</code> atau <code className="font-mono text-primary">&lt;sup&gt;م فا&lt;/sup&gt;</code>.</li>
                                        <li><strong>Berdiri Sendiri:</strong> Tulis terpisah dengan spasi, misal: <code className="font-mono text-primary">{'{فا:sup}'}</code>.</li>
                                    </ul>
                                </div>
                            </section>

                            {/* 5. Format Judul Bab & Sub-Bab */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">5</span>
                                    Format Judul Bab &amp; Sub-Bab (Fasal)
                                </h3>
                                <div className="space-y-2 text-xs">
                                    <div className="p-3 rounded-xl border border-border bg-card space-y-1.5">
                                        <p className="font-bold text-foreground">Judul Berdekorasi (Ornamen Tengah)</p>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">=== كِتَابُ الطَّهَارَةِ ===</code>
                                        <p className="text-[11px] text-muted-foreground">Otomatis ditampilkan rata tengah dengan garis pembatas ganda dan ornamen geometris pembuka bab.</p>
                                    </div>

                                    <div className="p-3 rounded-xl border border-border bg-card space-y-1.5">
                                        <p className="font-bold text-foreground">Judul Sub-Bab / Fasal Biasa</p>
                                        <code className="block p-2 rounded-lg bg-muted/60 font-mono text-primary">--- فَصْلٌ فِي فُرُوْضِ الْوُضُوْءِ ---</code>
                                        <p className="text-[11px] text-muted-foreground">Ditampilkan rata tengah sebagai sub-judul pemisah fasal tanpa ornamen tebal.</p>
                                    </div>
                                </div>
                            </section>

                            {/* 6. Format Penulisan Syair & Nadham Arab */}
                            <section className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-black">6</span>
                                        Format Penulisan Syair &amp; Nadham Arab
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(`[SYAIR]\nقَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ\n|*|\nأَحْمَدُ رَبِّي اللهَ خَيْرَ مَالِكِ\n||||\nمُصَلِّيًا عَلَى النَّبِيِّ الْمُصْطَفَى\n|*|\nوَآلِهِ الْمُسْتَكْمِلِينَ الشَّرَفَا\n[/SYAIR]`, 'syair-lengkap')}
                                        className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground transition"
                                    >
                                        {copiedSnippet === 'syair-lengkap' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>Salin Contoh Syair</span>
                                    </button>
                                </div>

                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Untuk naskah berbentuk bait puisi / nadham (seperti <em>Alfiyyah Ibnu Malik</em>, <em>Al-Imrithi</em>, <em>Aqidatul Awwam</em>, dll.), sistem Sorogan menyediakan tata letak khusus 2 kolom simetris (<strong>Shadr</strong> di sisi kanan dan <strong>'Ajuz</strong> di sisi kiri) lengkap dengan ornamen pemisah geometris.
                                </p>

                                {/* Tabel Token Khusus Syair */}
                                <div className="border border-border rounded-xl overflow-hidden text-xs">
                                    <table className="w-full text-left divide-y divide-border">
                                        <thead className="bg-muted/50 font-bold text-muted-foreground">
                                            <tr>
                                                <th className="p-2.5">Tag / Token</th>
                                                <th className="p-2.5">Nama Fungsi</th>
                                                <th className="p-2.5">Keterangan &amp; Efek Tampilan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-emerald-600 dark:text-emerald-400">[SYAIR]</td>
                                                <td className="p-2.5 font-bold">Awal Blok Syair</td>
                                                <td className="p-2.5 text-muted-foreground">Membuka wadah kartu syair 2 kolom berlatar lembut. Tulis sebelum kata pertama bait.</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">|*| <span className="text-[10px] text-muted-foreground font-normal">(atau ❖)</span></td>
                                                <td className="p-2.5 font-bold">Pemisah Syathr Berornamen</td>
                                                <td className="p-2.5 text-muted-foreground">Memisahkan paruh awal (<em>Shadr</em>) dan paruh akhir (<em>'Ajuz</em>). Menampilkan ornamen bintang ❖ di tengah bait.</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">||</td>
                                                <td className="p-2.5 font-bold">Pemisah Syathr Polos</td>
                                                <td className="p-2.5 text-muted-foreground">Memisahkan paruh bait tanpa ornamen tengah (jarak kolom bersih dua garis).</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-primary">||||</td>
                                                <td className="p-2.5 font-bold">Pemisah Antar-Bait</td>
                                                <td className="p-2.5 text-muted-foreground">Mengakhiri bait saat ini dan berganti ke baris bait berikutnya dalam satu blok puisi.</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2.5 font-mono font-bold text-rose-600 dark:text-rose-400">[/SYAIR]</td>
                                                <td className="p-2.5 font-bold">Akhir Blok Syair</td>
                                                <td className="p-2.5 text-muted-foreground">Menutup mode syair. Teks berikutnya otomatis kembali ke format prosa/narasi biasa.</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* Contoh Kode & Visualisasi */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                    {/* Contoh Penulisan */}
                                    <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                                        <p className="font-bold text-foreground flex items-center justify-between">
                                            <span>Contoh Urutan Baris / Kata:</span>
                                            <span className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground">Excel / Naskah</span>
                                        </p>
                                        <pre className="p-2.5 rounded-lg bg-muted/60 font-mono text-primary text-[11px] leading-relaxed overflow-x-auto">
{`[SYAIR]
قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ
|*|
أَحْمَدُ رَبِّي اللهَ خَيْرَ مَالِكِ
||||
مُصَلِّيًا عَلَى النَّبِيِّ الْمُصْطَفَى
|*|
وَآلِهِ الْمُسْتَكْمِلِينَ الشَّرَفَا
[/SYAIR]`}
                                        </pre>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                            Di Excel Sheet 2, tulis setiap token (<code>[SYAIR]</code>, <code>|*|</code>, dll.) pada <strong>baris tersendiri di Kolom A</strong>.
                                        </p>
                                    </div>

                                    {/* Hasil Tampilan */}
                                    <div className="p-3.5 rounded-xl border border-border bg-card space-y-2 flex flex-col justify-between">
                                        <div>
                                            <p className="font-bold text-foreground flex items-center justify-between">
                                                <span>Hasil Tampilan di Layar:</span>
                                                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">Responsif</span>
                                            </p>
                                            <div className="mt-2 p-3 rounded-lg bg-primary/[0.04] border border-primary/20 space-y-2 font-arabic text-sm text-center" dir="rtl">
                                                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                                                    <span className="text-primary font-bold">قَالَ مُحَمَّدٌ هُوَ ابْنُ مَالِكِ</span>
                                                    <span className="text-primary/70 text-xs font-sans">❖</span>
                                                    <span className="text-primary font-bold">أَحْمَدُ رَبِّي اللهَ خَيْرَ مَالِكِ</span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2 pt-1">
                                                    <span className="text-primary font-bold">مُصَلِّيًا عَلَى النَّبِيِّ الْمُصْطَفَى</span>
                                                    <span className="text-primary/70 text-xs font-sans">❖</span>
                                                    <span className="text-primary font-bold">وَآلِهِ الْمُسْتَكْمِلِينَ الشَّرَفَا</span>
                                                </div>
                                            </div>
                                        </div>
                                        <ul className="text-[11px] text-muted-foreground list-disc list-inside space-y-0.5 pt-1">
                                            <li><strong>Desktop:</strong> 2 kolom sejajar simetris dengan ornamen pemisah di titik tengah.</li>
                                            <li><strong>HP / Mobile:</strong> Paruh <em>'Ajuz</em> otomatis memiliki aksen garis vertikal pemisah.</li>
                                        </ul>
                                    </div>
                                </div>

                                {/* Tips Studio Editor */}
                                <div className="p-3 rounded-xl border border-dashed border-border bg-muted/20 space-y-1.5 text-xs">
                                    <p className="font-bold text-foreground flex items-center gap-1.5">
                                        <span>💡</span>
                                        <span>Tombol Cepat di Editor Studio:</span>
                                    </p>
                                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                                        Pada antarmuka <strong>Studio Editor</strong>, klik kata yang bersangkutan lalu buka <strong>Word Inspector &gt; Tab &quot;Format &amp; Struktur&quot;</strong>. Anda dapat mengklik tombol <strong>Awal Syair</strong>, <strong>Pemisah Ornamen</strong>, <strong>Pemisah Polos</strong>, <strong>Akhir Bait</strong>, atau <strong>Akhir Blok Syair</strong> secara instan tanpa perlu mengetik manual.
                                    </p>
                                </div>
                            </section>

                            {/* 7. Pemotong Sesi Kuis Tasykil */}
                            <section className="space-y-3">
                                <h3 className="font-extrabold text-sm sm:text-base text-foreground flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-xs font-black">7</span>
                                    Pemotong Sesi Kuis Tasykil ([TASYKIL_BREAK])
                                </h3>
                                <div className="space-y-2 text-xs">
                                    <p className="text-muted-foreground leading-relaxed">
                                        Untuk bab atau naskah yang panjang, Anda dapat memotong latihan kuis Mode Tasykil santri menjadi beberapa bagian/sesi belajar terpisah menggunakan penanda <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-cyan-600 dark:text-cyan-400 font-bold">[TASYKIL_BREAK: Judul Bagian]</code> atau <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-cyan-600 dark:text-cyan-400 font-bold">[TASYKIL_BREAK]</code>. Penanda ini menjadi penutup sekaligus pemberi judul untuk seluruh kata di belakangnya (dari awal teks atau break sebelumnya). Tambahkan penanda di paling akhir naskah jika ingin bagian akhir juga punya judul tersendiri.
                                    </p>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <div className="p-3 rounded-xl border border-border bg-card space-y-1.5">
                                            <p className="font-bold text-foreground">Di File Excel (Kolom A):</p>
                                            <code className="block p-2 rounded-lg bg-muted/60 font-mono text-cyan-600 dark:text-cyan-400 text-[11px]">
                                                [TASYKIL_BREAK: Rukun Wudhu]
                                            </code>
                                            <p className="text-[11px] text-muted-foreground">Tulis pada baris tersendiri di Kolom A di antara kelompok kata.</p>
                                        </div>

                                        <div className="p-3 rounded-xl border border-border bg-card space-y-1.5">
                                            <p className="font-bold text-foreground">Di Studio Editor Web:</p>
                                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                                                Klik kata mana saja &rarr; Buka <strong>Word Inspector &gt; Tab &quot;Tasykil&quot;</strong> atau <strong>Tab &quot;Format&quot;</strong> &rarr; Klik tombol <strong>&quot;✂️ Sisipkan Sesi Tasykil Baru Setelah Kata Ini&quot;</strong> dan beri nama bagian.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>
                    )}

                    {/* ================= TAB 2: FORMAT FILE EXCEL ================= */}
                    {activeTab === 'excel' && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-sm text-foreground space-y-1">
                                <p className="font-bold flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                    <FileSpreadsheet className="w-4 h-4" />
                                    Struktur 3 Sheet File Excel (.xlsx)
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    File Excel memungkinkan Anda menyusun materi kitab offline secara rapi dan mengimpornya sekaligus ke dalam sistem Sorogan Studio.
                                </p>
                            </div>

                            {/* Sheet 1: Info */}
                            <section className="space-y-2">
                                <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                                    <span>📄 Sheet 1: Info (Metadata Bab)</span>
                                </h3>
                                <p className="text-xs text-muted-foreground">Format 2 kolom (Kolom A = Kunci, Kolom B = Nilai):</p>
                                <div className="border border-border rounded-xl overflow-hidden text-xs">
                                    <table className="w-full text-left divide-y divide-border">
                                        <thead className="bg-muted/50 font-bold text-muted-foreground">
                                            <tr>
                                                <th className="p-2.5">Kolom A (Kunci)</th>
                                                <th className="p-2.5">Kolom B (Nilai)</th>
                                                <th className="p-2.5">Keterangan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            <tr>
                                                <td className="p-2 font-mono font-bold">Judul Latin</td>
                                                <td className="p-2">Bab Thaharah</td>
                                                <td className="p-2 text-muted-foreground">Nama bab dalam abjad Latin</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold">Judul Arab</td>
                                                <td className="p-2 font-arabic text-sm">كِتَابُ الطَّهَارَةِ</td>
                                                <td className="p-2 text-muted-foreground">Judul bab dalam aksara Arab</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold">Terjemahan Lengkap</td>
                                                <td className="p-2">Segala puji bagi Allah...</td>
                                                <td className="p-2 text-muted-foreground">Naskah terjemahan paragraf utuh</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </section>

                            {/* Sheet 2: Materi */}
                            <section className="space-y-2">
                                <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                                    <span>📖 Sheet 2: Materi (Kata Per-Kata)</span>
                                </h3>
                                <p className="text-xs text-muted-foreground">Setiap baris mewakili <strong>satu kata Arab</strong>:</p>
                                <div className="border border-border rounded-xl overflow-hidden text-xs">
                                    <table className="w-full text-left divide-y divide-border">
                                        <thead className="bg-muted/50 font-bold text-muted-foreground">
                                            <tr>
                                                <th className="p-2">Kol</th>
                                                <th className="p-2">Nama Kolom</th>
                                                <th className="p-2">Deskripsi Format</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">A</td>
                                                <td className="p-2 font-bold">Teks Arab (Wajib)</td>
                                                <td className="p-2 text-muted-foreground">Kata berharakat lengkap. Format khusus: <code>=== Judul ===</code>, <code>--- Fasal ---</code>, penanda syair <code>[SYAIR]</code>, <code>|*|</code>, <code>||</code>, <code>||||</code>, <code>[/SYAIR]</code>, serta pemotong kuis <code>[TASYKIL_BREAK: Judul]</code></td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">B</td>
                                                <td className="p-2 font-bold">Terjemahan</td>
                                                <td className="p-2 text-muted-foreground">Makna kata Indonesia (misal: <code>[adapun] segala puji</code>)</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">C</td>
                                                <td className="p-2 font-bold">Simbol Logat</td>
                                                <td className="p-2 text-muted-foreground">Contoh: <code>m:tr</code> atau <code>[kh]:tl</code></td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">D</td>
                                                <td className="p-2 font-bold">Pegon Indonesia</td>
                                                <td className="p-2 text-muted-foreground">Makna pegon aksara Arab-Melayu. Mendukung simbol mikro <code>{'{م:tr}'}</code> dan <code>[kata]</code></td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">E</td>
                                                <td className="p-2 font-bold">I'rab / Kedudukan</td>
                                                <td className="p-2 text-muted-foreground">Penjelasan tata bahasa (Nahwu / Sharaf)</td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">F</td>
                                                <td className="p-2 font-bold">Opsi Tasykil</td>
                                                <td className="p-2 text-muted-foreground">Pilihan harakat jebakan kuis: <code>الْحَمْدَ,الْحَمْدِ</code></td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">G</td>
                                                <td className="p-2 font-bold">Kamus</td>
                                                <td className="p-2 text-muted-foreground">Penjelasan kosakata format <code>Arab : Latin</code></td>
                                            </tr>
                                            <tr>
                                                <td className="p-2 font-mono font-bold text-primary">H-I</td>
                                                <td className="p-2 font-bold">Pegon Sunda & Jawa</td>
                                                <td className="p-2 text-muted-foreground">Makna gandul Sunda (H) dan Jawa (I). Mendukung simbol mikro <code>{'{...}'}</code></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </section>

                            {/* Baris Kosong */}
                            <section className="p-3.5 rounded-xl border border-border bg-muted/20 text-xs space-y-1.5">
                                <h4 className="font-bold text-foreground">📌 Penanganan Baris Kosong di Excel:</h4>
                                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                                    <li><strong>1 Baris Kosong:</strong> Memaksa baris baru (<em>Line break</em>) pada baris berikutnya.</li>
                                    <li><strong>2 Baris Kosong atau Lebih:</strong> Memulai paragraf baru dengan jarak spasi atas lebih longgar.</li>
                                </ul>
                            </section>

                            {/* Format Syair di Excel */}
                            <section className="p-3.5 rounded-xl border border-border bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/20 text-xs space-y-2">
                                <h4 className="font-bold text-foreground flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                    <span>📜 Penulisan Bait Syair di Excel (Sheet 2):</span>
                                </h4>
                                <ul className="list-disc list-inside space-y-1 text-muted-foreground leading-relaxed">
                                    <li>Tulis setiap token penanda syair (<code>[SYAIR]</code>, <code>|*|</code>, <code>||</code>, <code>||||</code>, <code>[/SYAIR]</code>) pada <strong>1 baris tersendiri di Kolom A</strong> (Kolom B sampai I dikosongkan).</li>
                                    <li>Kata-kata pada paruh awal (<em>Shadr</em>) dan paruh akhir (<em>'Ajuz</em>) ditulis kata per kata di baris-baris di antara token pemisah, sehingga setiap kata tetap memiliki arti per kata, harakat, logat, dan pegon.</li>
                                    <li>Gunakan <code>|*|</code> untuk memisahkan Shadr dan 'Ajuz dengan ornamen bintang ❖ di tengah, atau <code>||</code> untuk pemisah dua garis polos.</li>
                                    <li>Gunakan <code>||||</code> di akhir bait untuk berganti ke bait berikutnya, lalu tutup bait terakhir dengan <code>[/SYAIR]</code>.</li>
                                </ul>
                            </section>

                            {/* Format Tasykil Break di Excel */}
                            <section className="p-3.5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 dark:bg-cyan-500/10 text-xs space-y-2">
                                <h4 className="font-bold text-foreground flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300">
                                    <span>✂️ Pemotong Sesi Kuis Tasykil di Excel (Sheet 2):</span>
                                </h4>
                                <ul className="list-disc list-inside space-y-1 text-muted-foreground leading-relaxed">
                                    <li>Untuk membagi bab panjang menjadi beberapa sesi kuis, tulis <code className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">[TASYKIL_BREAK: Nama Bagian]</code> atau <code className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">[TASYKIL_BREAK]</code> pada <strong>1 baris tersendiri di Kolom A</strong>.</li>
                                    <li>Kolom B sampai I pada baris tersebut dapat dikosongkan.</li>
                                    <li>Baris kosong apa pun di atas atau di bawah penanda ini akan dinormalkan otomatis sehingga tidak memicu paragraf kosong liar.</li>
                                </ul>
                            </section>
                        </div>
                    )}

                    {/* ================= TAB 3: MDX & MERMAID ================= */}
                    {activeTab === 'mdx' && (
                        <div className="space-y-6">
                            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs sm:text-sm text-foreground space-y-1">
                                <p className="font-bold flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
                                    <Code className="w-4 h-4" />
                                    Penulisan Syarah Naratif & Diagram Interaktif
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Format <code>.mdx</code> menggabungkan fleksibilitas Markdown dengan diagram alur <strong>Mermaid.js</strong> yang otomatis adaptif dengan mode gelap & terang.
                                </p>
                            </div>

                            {/* Frontmatter */}
                            <section className="space-y-2">
                                <h3 className="font-extrabold text-sm text-foreground">1. Frontmatter Judul (Wajib di Awal File)</h3>
                                <div className="p-3 rounded-xl border border-border bg-card">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-muted-foreground">YAML Header</span>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard('---\ntitle: "Pengantar Fiqih"\ntitleArabic: "مقدمة الفقه"\n---', 'fm')}
                                            className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                            {copiedSnippet === 'fm' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                            <span>Salin</span>
                                        </button>
                                    </div>
                                    <pre className="p-2.5 rounded-lg bg-muted/60 font-mono text-xs text-primary overflow-x-auto">
{`---
title: "Pengantar Fiqih"
titleArabic: "مقدمة الفقه"
---`}
                                    </pre>
                                </div>
                            </section>

                            {/* Diagram Mermaid */}
                            <section className="space-y-2">
                                <h3 className="font-extrabold text-sm text-foreground">2. Diagram Alur Mermaid (Flowchart)</h3>
                                <p className="text-xs text-muted-foreground">
                                    Tulis diagram menggunakan blok kode dengan penanda bahasa <code>mermaid</code>:
                                </p>
                                <div className="p-3 rounded-xl border border-border bg-card">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-muted-foreground">Contoh Sintaks Mermaid Flowchart</span>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard('```mermaid\ngraph TD;\n    A[Syarat Shalat] --> B(Suci dari Hadats);\n    A --> C(Menutup Aurat);\n    B --> D{Sudah Wudhu?};\n    D -- Ya --> E[Sah];\n    D -- Tidak --> F[Batal];\n```', 'mermaid')}
                                            className="px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                        >
                                            {copiedSnippet === 'mermaid' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                            <span>Salin Diagram</span>
                                        </button>
                                    </div>
                                    <pre className="p-2.5 rounded-lg bg-muted/60 font-mono text-xs text-primary overflow-x-auto">
{`\`\`\`mermaid
graph TD;
    A[Syarat Shalat] --> B(Suci dari Hadats);
    A --> C(Menutup Aurat);
    B --> D{Sudah Wudhu?};
    D -- Ya --> E[Sah];
    D -- Tidak --> F[Batal];
\`\`\``}
                                    </pre>
                                </div>
                            </section>
                        </div>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="p-4 border-t border-border/80 bg-muted/20 flex items-center justify-between shrink-0">
                    <p className="text-[11px] text-muted-foreground">
                        File panduan lengkap ini tersinkronisasi otomatis dengan Sorogan Studio.
                    </p>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition shadow-xs cursor-pointer"
                    >
                        Tutup Panduan
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StudioGuideModal;
