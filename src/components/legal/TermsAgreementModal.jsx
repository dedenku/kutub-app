import React, { useState, useEffect } from 'react';
import { 
    ShieldCheck, 
    FileText, 
    Scale, 
    CheckCircle2, 
    ExternalLink, 
    AlertTriangle, 
    ChevronDown, 
    Lock,
    XCircle,
    Info
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabaseClient';

export const CURRENT_TERMS_VERSION = 'v2026.10';
const STORAGE_KEY = 'sorogan_terms_agreed_version';

const TermsAgreementModal = () => {
    const { user, profile, isLoading, signOut } = useAuth();

    const [isOpen, setIsOpen] = useState(false);
    const [isChecked, setIsChecked] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeclineWarning, setShowDeclineWarning] = useState(false);

    useEffect(() => {
        // 1. Jika status autentikasi masih loading, jangan tampilkan modal (cegah flicker saat refresh)
        if (isLoading) {
            setIsOpen(false);
            return;
        }

        // 2. Jika pengguna TIDAK LOGIN (tamu / anonim), jangan pernah tampilkan modal
        if (!user) {
            setIsOpen(false);
            return;
        }

        const userStorageKey = `${STORAGE_KEY}_${user.id}`;
        const localVersion = localStorage.getItem(userStorageKey);
        const isAgreedLocal = localVersion === CURRENT_TERMS_VERSION;

        // 3. Jika di localStorage sudah terbukti setuju, langsung pastikan modal tertutup
        if (isAgreedLocal) {
            setIsOpen(false);
            return;
        }

        // 4. Jika di localStorage belum ada dan data profil masih dalam proses fetch, tunggu hingga profil siap
        if (profile === null) {
            setIsOpen(false);
            return;
        }

        const profileVersion = profile?.terms_agreed_version;
        const isAgreedProfile = profileVersion === CURRENT_TERMS_VERSION;

        // Auto-cache ke localStorage jika profil di database sudah menyetujui
        if (isAgreedProfile) {
            try {
                localStorage.setItem(userStorageKey, CURRENT_TERMS_VERSION);
            } catch (_) {}
            setIsOpen(false);
            return;
        }

        // 5. Tampilkan modal HANYA jika akun yang login benar-benar belum menyetujui versi terbaru
        setIsOpen(true);
    }, [user, profile, isLoading]);

    const handleAccept = async () => {
        if (!isChecked || !user) return;

        setIsSubmitting(true);
        try {
            const userStorageKey = `${STORAGE_KEY}_${user.id}`;
            // 1. Simpan di localStorage perangkat untuk user ini
            localStorage.setItem(userStorageKey, CURRENT_TERMS_VERSION);

            // 2. Simpan jejak audit ke tabel profiles Supabase
            if (supabase) {
                await supabase
                    .from('profiles')
                    .update({
                        terms_agreed_at: new Date().toISOString(),
                        terms_agreed_version: CURRENT_TERMS_VERSION
                    })
                    .eq('id', user.id);
            }

            setIsOpen(false);
            setShowDeclineWarning(false);
        } catch (err) {
            console.warn('Gagal mencatat audit persetujuan ke database:', err);
            setIsOpen(false);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDecline = () => {
        setShowDeclineWarning(true);
    };

    const handleLogout = async () => {
        setIsOpen(false);
        if (signOut) {
            await signOut();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-card border border-border rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
                {/* Header Modal */}
                <div className="p-5 sm:p-6 pb-4 border-b border-border bg-gradient-to-r from-primary/10 via-background to-background">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-xs shrink-0">
                            <Scale className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                                    Persetujuan Layanan & Lisensi
                                </h2>
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary/15 text-primary uppercase">
                                    EULA
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Harap baca dan setujui ketentuan penggunaan sebelum melanjutkan ke Sorogan App.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Body: Scrollable Agreement Summary */}
                <div className="p-5 sm:p-6 space-y-4 overflow-y-auto text-xs leading-relaxed flex-1 select-text">
                    <div className="p-3.5 rounded-2xl bg-muted/50 border border-border flex items-start gap-2.5 text-muted-foreground">
                        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>
                            Seperti halnya instalasi perangkat lunak (software), penggunaan platform Sorogan App tunduk pada kesepakatan hukum antara Anda dan pihak pengembang.
                        </span>
                    </div>

                    <div className="space-y-3 font-normal text-foreground/90">
                        {/* Poin 1: Penyesuaian Monetisasi */}
                        <div className="p-3.5 rounded-2xl bg-card border border-border space-y-1">
                            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-primary">
                                <span className="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                                <span>1. Hak Pengalihan Status Gratis & Terbuka (Open Access)</span>
                            </h4>
                            <p className="text-muted-foreground pl-3.5 leading-normal">
                                Pengembang berhak sewaktu-waktu mengubah status kitab gratis menjadi berbayar, atau sebaliknya menjadikan kitab berbayar terbuka gratis untuk umum (wakaf/sponsor). Pembeli terdahulu tidak berhak menuntut pengembalian dana (refund) atau kompensasi tunai.
                            </p>
                        </div>

                        {/* Poin 2: Penutupan Layanan Permanen */}
                        <div className="p-3.5 rounded-2xl bg-card border border-border space-y-1">
                            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
                                <span>2. Kebijakan Lifetime Access & Penutupan Platform</span>
                            </h4>
                            <p className="text-muted-foreground pl-3.5 leading-normal">
                                Akses "Lifetime" berlaku selama platform Sorogan App beroperasi (lifetime of the service). Pengembang berhak menghentikan layanan permanen dengan pemberitahuan 30 hari sebelumnya dan bebas dari tuntutan ganti rugi finansial.
                            </p>
                        </div>

                        {/* Poin 3: 1 Akun 1 Perangkat */}
                        <div className="p-3.5 rounded-2xl bg-card border border-border space-y-1">
                            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                <span>3. Kebijakan Sesi Tunggal (1 Akun 1 Perangkat)</span>
                            </h4>
                            <p className="text-muted-foreground pl-3.5 leading-normal">
                                Hak akses materi digital bersifat personal. Dilarang keras menyewakan ulang, menjual kembali, atau membagikan akun kepada pihak lain.
                            </p>
                        </div>

                        {/* Poin 4: Hak Cipta & Anti-Scraping */}
                        <div className="p-3.5 rounded-2xl bg-card border border-border space-y-1">
                            <h4 className="font-bold text-foreground flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                                <span>4. Perlindungan Hak Cipta & Larangan Scraping</span>
                            </h4>
                            <p className="text-muted-foreground pl-3.5 leading-normal">
                                Karya pemenggalan kata, rumus logat pegon, dan naskah terjemahan dilindungi UU Hak Cipta No. 28/2014. Dilarang melakukan bot scraping otomatis atau kloning aplikasi.
                            </p>
                        </div>
                    </div>

                    {/* Link ke Dokumen Lengkap */}
                    <div className="pt-1 flex items-center justify-center gap-4 text-[11px] font-bold text-primary flex-wrap">
                        <a 
                            href="/terms" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="inline-flex items-center gap-1 hover:underline"
                        >
                            <span>Syarat & Ketentuan Penuh</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className="text-muted-foreground/40">•</span>
                        <a 
                            href="/license" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="inline-flex items-center gap-1 hover:underline"
                        >
                            <span>Lisensi Konten</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className="text-muted-foreground/40">•</span>
                        <a 
                            href="/privacy" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="inline-flex items-center gap-1 hover:underline"
                        >
                            <span>Kebijakan Privasi</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>

                    {/* Peringatan jika Menolak */}
                    {showDeclineWarning && (
                        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs space-y-2 animate-in fade-in duration-200">
                            <p className="font-bold flex items-center gap-1.5 text-xs">
                                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                                <span>Persetujuan Diperlukan untuk Akun Terdaftar</span>
                            </p>
                            <p className="text-[11px] leading-relaxed">
                                Persetujuan Syarat & Ketentuan serta Lisensi Konten diperlukan untuk menggunakan akun Anda di Sorogan App. Jika Anda tidak menyetujui ketentuan ini, Anda dapat keluar dari akun dan tetap mengakses materi terbuka sebagai tamu biasa.
                            </p>
                            <div className="pt-1">
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                                >
                                    Keluar dari Akun (Logout)
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Modal: Checkbox & Tombol Aksi */}
                <div className="p-5 sm:p-6 pt-3 border-t border-border bg-card space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer group select-none">
                        <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                                setIsChecked(e.target.checked);
                                if (e.target.checked) setShowDeclineWarning(false);
                            }}
                            className="mt-0.5 w-4 h-4 rounded text-primary focus:ring-primary border-border cursor-pointer shrink-0 accent-primary"
                        />
                        <span className="text-xs text-foreground/90 font-medium leading-relaxed group-hover:text-foreground transition">
                            Saya telah membaca, memahami, dan <strong>menyetujui seluruh Syarat & Ketentuan Layanan</strong>, Lisensi Hak Cipta Konten, serta Kebijakan Privasi Sorogan App.
                        </span>
                    </label>

                    <div className="flex flex-col-reverse sm:flex-row items-center gap-2 pt-1">
                        <button
                            type="button"
                            onClick={handleDecline}
                            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                        >
                            Tolak Ketentuan
                        </button>

                        <button
                            type="button"
                            onClick={handleAccept}
                            disabled={!isChecked || isSubmitting}
                            className="w-full sm:flex-1 py-2.5 px-4 bg-primary text-primary-foreground font-black text-xs rounded-xl shadow-xs hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{isSubmitting ? 'Menyimpan...' : 'Setuju & Gunakan Aplikasi'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TermsAgreementModal;
