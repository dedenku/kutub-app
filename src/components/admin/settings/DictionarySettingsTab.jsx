import React from 'react';
import { BookMarked, BookOpen, AlertTriangle, RotateCcw, CheckCircle2, XCircle, Info, ShieldCheck } from 'lucide-react';

const DICTIONARY_CARDS = [
  {
    id: 'wasith',
    arabicName: 'المعجم الوسيط',
    transliteration: 'Al-Mu\'jam Al-Wasith',
    author: 'Majma\' Al-Lughah Al-Arabiyyah (Kairo)',
    era: 'Modern Kontemporer',
    entriesCount: '~30.000 Lema',
    badge: 'Modern-Standar',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    description: 'Kamus bahasa Arab modern yang disusun oleh tim pakar bahasa Kairo. Bahasa lugas, definisi teratur, dan sangat cocok untuk santri semua jenjang pembelajaran.',
    recommendedFor: "Rujukan umum santri ibtida'i hingga 'Aliyah"
  },
  {
    id: 'muhith',
    arabicName: 'القاموس المحيط',
    transliteration: 'Al-Qamus Al-Muhith',
    author: 'Majduddin Muhammad bin Ya\'qub Al-Fairuzabadi (Wafat 817 H)',
    era: 'Klasik Pertengahan',
    entriesCount: '~40.000 Lema',
    badge: 'Klasik-Alfabetis',
    badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    description: 'Leksikon klasik yang sangat populer di pesantren. Menggunakan singkatan rumuz leksikografi khas dan pemadatan definisi yang tajam.',
    recommendedFor: 'Rujukan muthola\'ah kitab fiqih, tafsir, dan ushul'
  },
  {
    id: 'shihah',
    arabicName: 'الصحاح (تاج اللغة وصحاح العربية)',
    transliteration: 'Ash-Shihah Tajul Lughah',
    author: 'Ismail bin Hammad Al-Jauhari (Wafat 393 H)',
    era: 'Klasik Salaf',
    entriesCount: '~40.000 Lema',
    badge: 'Bahasa Murni',
    badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    description: 'Tonggak leksikografi Arab murni. Al-Jauhari hanya mencatat lafazh Arab yang terverifikasi keshahihan kosa katanya (ash-shahih). Disusun dengan sistem huruf akhir bab dan fashl.',
    recommendedFor: 'Rujukan sastra, balaghah, dan naskah Arab kuno'
  },
  {
    id: 'lisan',
    arabicName: 'لسان العرب',
    transliteration: 'Lisanul Arab',
    author: 'Ibnu Manzhur Al-Anshari (Wafat 711 H)',
    era: 'Klasik Komprehensif',
    entriesCount: '~80.000 Lema',
    badge: 'Ensiklopedia Terlengkap',
    badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    description: 'Karya leksikografi terbesar dalam peradaban Islam. Memadukan lima induk kamus terdahulu lengkap dengan syawahid Al-Qur\'an, Hadits, dan syair-syair jahiliyah.',
    recommendedFor: 'Rujukan penelitian mendalam, asatidz, dan muhaqqiq'
  }
];

export const DictionarySettingsTab = ({ config, onChange, onResetTab }) => {
  const dictionaries = config?.dictionaries || {};

  const handleToggle = (id) => {
    const current = dictionaries[id] ?? { enabled: true };
    const nextEnabled = current.enabled !== false ? false : true;

    onChange({
      ...config,
      dictionaries: {
        ...dictionaries,
        [id]: {
          ...(typeof current === 'object' ? current : {}),
          id,
          enabled: nextEnabled
        }
      }
    });
  };

  const activeCount = DICTIONARY_CARDS.filter(
    d => dictionaries[d.id]?.enabled !== false
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Tab */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <BookMarked size={18} className="text-primary" />
            <span>Pengaturan Kamus Arab-Arab Global</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Kontrol visibilitas empat induk leksikon bahasa Arab di seluruh aplikasi Sorogan OS.
          </p>
        </div>

        {onResetTab && (
          <button
            type="button"
            onClick={onResetTab}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition cursor-pointer"
            title="Kembalikan konfigurasi kamus ke setelan pabrik"
          >
            <RotateCcw size={13} />
            <span>Reset Bagian Ini</span>
          </button>
        )}
      </div>

      {/* Info Cascading Policy & Ringkasan */}
      <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
        <div className="flex items-start gap-3">
          <Info size={16} className="text-primary mt-0.5 shrink-0" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-foreground">
              Kebijakan Hirarki Kamus (Cascading Control):
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Kamus yang dinonaktifkan di halaman ini akan otomatis disembunyikan dari santri pada <span className="text-foreground font-semibold">seluruh kitab</span> tanpa perlu mengedit metadata masing-masing kitab. Jika diaktifkan di sini, ketersediaannya di reader tetap dapat dibatasi per-kitab melalui menu <span className="text-foreground font-semibold">Katalog Kitab → Edit Metadata</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
          <span className="text-muted-foreground">Status Operasional Global:</span>
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${activeCount > 0 ? 'bg-emerald-500' : 'bg-destructive'}`} />
            <span>{activeCount} dari 4 Kamus Aktif</span>
          </span>
        </div>
      </div>

      {/* Peringatan jika semua kamus mati */}
      {activeCount === 0 && (
        <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/30 flex items-start gap-3 text-destructive">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="text-xs space-y-1">
            <h4 className="font-bold">Seluruh Kamus Arab Sedang Nonaktif</h4>
            <p className="leading-relaxed">
              Tab pencarian makna leksikon di reader santri akan dinonaktifkan sepenuhnya. Fitur analisis I'rab dan Terjemahan Per-Kata tetap berfungsi secara normal.
            </p>
          </div>
        </div>
      )}

      {/* Daftar Kartu Kamus */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DICTIONARY_CARDS.map((dict) => {
          const isEnabled = dictionaries[dict.id]?.enabled !== false;

          return (
            <div
              key={dict.id}
              className={`p-5 rounded-3xl border transition-all duration-200 flex flex-col justify-between ${
                isEnabled
                  ? 'bg-card border-border shadow-xs hover:border-primary/40'
                  : 'bg-muted/20 border-border/60 opacity-80'
              }`}
            >
              <div className="space-y-3.5">
                {/* Header Kartu & Toggle Switch */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-mono font-semibold uppercase text-muted-foreground tracking-wider block">
                      {dict.era}
                    </span>
                    <h3 className="font-amiri text-lg font-bold text-foreground leading-snug">
                      {dict.arabicName}
                    </h3>
                    <p className="text-xs font-semibold text-primary">
                      {dict.transliteration}
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() => handleToggle(dict.id)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                  </label>
                </div>

                {/* Penyusun & Badge Karakteristik */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${dict.badgeColor}`}>
                    {dict.badge}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {dict.entriesCount}
                  </span>
                </div>

                <div className="text-xs text-muted-foreground space-y-1">
                  <p className="text-[11px] font-medium text-foreground">
                    Penyusun: <span className="text-muted-foreground font-normal">{dict.author}</span>
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    {dict.description}
                  </p>
                </div>
              </div>

              {/* Footer Kartu */}
              <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground italic truncate max-w-[220px]">
                  {dict.recommendedFor}
                </span>

                <span className={`font-semibold flex items-center gap-1 shrink-0 ${
                  isEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                }`}>
                  {isEnabled ? (
                    <>
                      <CheckCircle2 size={13} />
                      <span>Aktif Global</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={13} />
                      <span>Nonaktif</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Atribusi Resmi Lisensi */}
      <div className="p-4 rounded-2xl border border-border/80 bg-background text-xs text-muted-foreground flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-primary shrink-0" />
          <span>
            Data leksikon bersumber dari proyek terbuka <code className="text-foreground font-mono font-semibold">wizsk/arabic_lexicons</code> (Lisensi GPL-3.0).
          </span>
        </div>
        <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
          Versi Offline Chunked JSON
        </span>
      </div>
    </div>
  );
};

export default DictionarySettingsTab;
