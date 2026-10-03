import React from 'react';
import { HelpCircle, MessageCircle, Zap, Smartphone, RefreshCw } from 'lucide-react';

export const CatalogFaq = () => {
    return (
        <div className="bg-card border border-border rounded-3xl p-6 sm:p-10 space-y-6 shadow-xs">
            <div className="text-center max-w-xl mx-auto space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                    <HelpCircle className="w-6 h-6 text-primary" />
                    <span>Pertanyaan yang Sering Diajukan (FAQ)</span>
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                    Informasi lengkap mengenai aktivasi, metode pembayaran, dan keamanan akun Anda.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-primary shrink-0" />
                        <span>Bagaimana cara memesan dan melakukan pembayaran?</span>
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Klik tombol pesan pada paket atau kitab yang Anda inginkan. Anda akan diarahkan ke WhatsApp Admin dengan template pesan otomatis. Pembayaran dapat dilakukan via Transfer Bank atau QRIS.
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Zap className="w-4 h-4 text-primary shrink-0" />
                        <span>Berapa lama proses aktivasi setelah transfer?</span>
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Setelah Anda mengirimkan bukti transfer ke Admin, hak akses akan langsung diaktifkan dalam waktu 1-5 menit pada email Google yang Anda gunakan untuk login.
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-primary shrink-0" />
                        <span>Apakah 1 akun bisa digunakan di banyak HP/Laptop?</span>
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Aplikasi menggunakan sistem keamanan <strong>1 Akun = 1 Perangkat Aktif</strong>. Anda dapat berpindah perangkat kapan saja, namun perangkat sebelumnya akan otomatis keluar (<em>logout</em>) demi keamanan data.
                    </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-primary shrink-0" />
                        <span>Apakah masa sewa bisa diperpanjang sebelum habis?</span>
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Bisa. Jika Anda memperpanjang masa sewa sebelum kedaluwarsa, durasi paket baru akan otomatis diakumulasikan ke sisa hari yang sedang berjalan.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CatalogFaq;
