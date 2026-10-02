import React, { useState } from 'react';
import { Scale, BookOpen } from 'lucide-react';
import { cn } from '../../lib/utils';

export const MatriksMadzhab = ({
    masalah = 'Perbandingan Hukum 4 Madzhab',
    judul,
    syafii = 'Pendapat madzhab Syafi\'i...',
    hanafi = 'Pendapat madzhab Hanafi...',
    maliki = 'Pendapat madzhab Maliki...',
    hanbali = 'Pendapat madzhab Hanbali...'
}) => {
    const titleText = judul || masalah;
    const [activeTab, setActiveTab] = useState('syafii');

    const madzhabs = [
        { id: 'syafii', name: 'Asy-Syafi\'i', desc: syafii, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
        { id: 'hanafi', name: 'Al-Hanafi', desc: hanafi, color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/30' },
        { id: 'maliki', name: 'Al-Maliki', desc: maliki, color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30' },
        { id: 'hanbali', name: 'Al-Hanbali', desc: hanbali, color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/30' }
    ];

    const current = madzhabs.find(m => m.id === activeTab) || madzhabs[0];

    return (
        <div className="my-6 p-5 sm:p-6 rounded-3xl border border-purple-500/20 bg-card shadow-md space-y-4 not-prose">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
                <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                    <Scale size={18} />
                </span>
                <div>
                    <h4 className="font-bold text-sm sm:text-base text-foreground">⚖️ Komparasi 4 Madzhab</h4>
                    <p className="text-[11px] text-muted-foreground">{titleText}</p>
                </div>
            </div>

            {/* Tab Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-muted/40 rounded-2xl border border-border">
                {madzhabs.map(m => (
                    <button
                        key={m.id}
                        type="button"
                        onClick={() => setActiveTab(m.id)}
                        className={cn(
                            "py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer text-center",
                            activeTab === m.id
                                ? "bg-background text-foreground shadow-xs border border-border"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {m.name}
                    </button>
                ))}
            </div>

            {/* Tab Content Display */}
            <div className={cn("p-4 sm:p-5 rounded-2xl border transition-all duration-300", current.color)}>
                <div className="font-bold text-xs uppercase tracking-wider mb-1.5 opacity-80">
                    Madzhab {current.name}
                </div>
                <div className="text-xs sm:text-sm leading-relaxed font-medium">
                    {current.desc}
                </div>
            </div>
        </div>
    );
};

export default {
    id: 'matriks-madzhab',
    name: '⚖️ Matriks Komparasi 4 Madzhab',
    icon: '⚖️',
    category: 'Fiqih',
    type: 'component',
    scope: ['syarah', 'translation', 'general'],
    description: 'Komponen interaktif perbandingan 4 madzhab dengan tab.',
    component: MatriksMadzhab,
    content: `<MatriksMadzhab
  masalah="Hukum Membaca Basmalah dalam Shalat"
  syafii="Wajib dibaca Jahr pada shalat Jahriyyah karena Basmalah adalah ayat pertama surat Al-Fatihah."
  hanafi="Sunnah dibaca Sirr (pelan), bukan bagian dari Al-Fatihah melainkan pemisah antar-surat."
  maliki="Makruh dibaca pada shalat fardhu baik sirr maupun jahr."
  hanbali="Sunnah dibaca Sirr sebelum membaca Al-Fatihah."
/>`
};
