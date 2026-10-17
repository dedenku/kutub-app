import React from 'react';
import { Flag, Mail, Phone, RotateCcw } from 'lucide-react';

export const ReportSettingsTab = ({ config, onChange, onResetTab }) => {
  const report = config?.reportIssue || {};

  const handleUpdate = (field, value) => {
    onChange({
      ...config,
      reportIssue: {
        ...report,
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Flag size={18} className="text-primary" />
            <span>Pengaturan Tashih & Koreksi Naskah</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Saluran email dan WhatsApp yang menerima laporan salah harakat, makna pegon, atau rumuz dari santri.
          </p>
        </div>

        {onResetTab && (
          <button
            type="button"
            onClick={onResetTab}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition cursor-pointer"
            title="Kembalikan tab ini ke bawaan pabrik"
          >
            <RotateCcw size={13} />
            <span>Reset Bagian Ini</span>
          </button>
        )}
      </div>

      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <label className="flex items-center justify-between p-4 rounded-2xl border border-border bg-background cursor-pointer">
          <div>
            <span className="text-xs font-bold text-foreground block">Aktifkan Tombol Lapor Tashih</span>
            <span className="text-[11px] text-muted-foreground">Tampilkan tombol bendera laporan di bilah bawah santri</span>
          </div>
          <input
            type="checkbox"
            checked={report.enabled !== false}
            onChange={(e) => handleUpdate('enabled', e.target.checked)}
            className="w-4 h-4 accent-primary rounded cursor-pointer"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Mail size={14} className="text-primary" />
              <span>Email Tim Tashih & Redaksi</span>
            </label>
            <input
              type="email"
              value={report.email || ''}
              onChange={(e) => handleUpdate('email', e.target.value)}
              placeholder="Contoh: redaksi@kutub.app"
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">
              Nama Admin / Tim Redaksi
            </label>
            <input
              type="text"
              value={report.adminName || ''}
              onChange={(e) => handleUpdate('adminName', e.target.value)}
              placeholder="Contoh: Tim Tashih & Redaksi Naskah"
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-border/80 space-y-4">
          <label className="flex items-center justify-between p-4 rounded-2xl border border-border bg-background cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Opsi Kirim Laporan via WhatsApp</span>
              <span className="text-[11px] text-muted-foreground">Izinkan santri mengirim koreksi langsung ke WhatsApp Tashih</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(report.showWhatsAppOption)}
              onChange={(e) => handleUpdate('showWhatsAppOption', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          {report.showWhatsAppOption && (
            <div className="space-y-1.5 bg-muted/20 p-4 rounded-2xl border border-border">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Phone size={14} className="text-primary" />
                <span>Nomor WhatsApp Tim Tashih</span>
              </label>
              <input
                type="text"
                value={report.whatsAppNumber || ''}
                onChange={(e) => handleUpdate('whatsAppNumber', e.target.value)}
                placeholder="Contoh: 6283116969991"
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-[11px] text-muted-foreground">
                Gunakan awalan kode negara (misal 628...). Nomor ini bisa dibedakan dari nomor admin penjualan.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportSettingsTab;
