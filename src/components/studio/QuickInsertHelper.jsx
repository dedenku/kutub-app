import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

export const QUICK_INSERT_CONFIG = {
    terjemahan: {
        id: 'terjemahan',
        title: 'Terjemah Latin',
        badge: '🇮🇩 Latin ID',
        description: 'Kata per kata Bahasa Indonesia',
        items: [
            { label: '[adapun]', token: '[adapun]', desc: 'Mubtada' },
            { label: '[yaitu]', token: '[yaitu]', desc: 'Khabar' },
            { label: '[ialah]', token: '[ialah]', desc: 'Khabar' },
            { label: '[adalah]', token: '[adalah]', desc: 'Khabar' },
            { label: '[di dalam]', token: '[di dalam]', desc: 'Dzorof / Fi' },
            { label: '[dengan]', token: '[dengan]', desc: 'Bi' },
            { label: '[dari]', token: '[dari]', desc: 'Min / \'An' },
            { label: '[maka]', token: '[maka]', desc: 'Fa' },
            { label: '[padahal]', token: '[padahal]', desc: 'Hal' },
            { label: '[karena]', token: '[karena]', desc: 'Li' },
            { label: '[kepada]', token: '[kepada]', desc: 'Ila' },
            { label: '[atas]', token: '[atas]', desc: '\'Ala' },
            { label: '[seperti]', token: '[seperti]', desc: 'Kaf' },
            { label: '[tentang]', token: '[tentang]', desc: '\'An' },
            { label: '[bagi]', token: '[bagi]', desc: 'Li' },
            { label: '[...]', token: '[...]', desc: 'Kurung Siku' },
            { label: '(yakni)', token: '(yakni)', desc: 'Penjelas' },
            { label: '(artinya)', token: '(artinya)', desc: 'Makna' },
            { label: '{F}', token: '{F}', desc: 'Faedah' },
            { label: '{M}', token: '{M}', desc: 'Makna' }
        ]
    },
    pegon_id: {
        id: 'pegon_id',
        title: 'Pegon ID',
        badge: '📜 Pegon ID',
        description: 'Gandul Pesantren Bahasa Indonesia',
        items: [
            { label: '[adapun]', token: '[adapun]', desc: 'Mubtada' },
            { label: '[yaitu]', token: '[yaitu]', desc: 'Khabar' },
            { label: '[ialah]', token: '[ialah]', desc: 'Khabar' },
            { label: '[bermula]', token: '[bermula]', desc: 'Mubtada' },
            { label: '[di dalam]', token: '[di dalam]', desc: 'Fi' },
            { label: '[dengan]', token: '[dengan]', desc: 'Bi' },
            { label: '[dari]', token: '[dari]', desc: 'Min' },
            { label: '[maka]', token: '[maka]', desc: 'Fa' },
            { label: '[padahal]', token: '[padahal]', desc: 'Hal' },
            { label: '[karena]', token: '[karena]', desc: 'Li' },
            { label: '[kepada]', token: '[kepada]', desc: 'Ila' },
            { label: '[atas]', token: '[atas]', desc: '\'Ala' },
            { label: '[seperti]', token: '[seperti]', desc: 'Kaf' },
            { label: '[...]', token: '[...]', desc: 'Kurung Siku' },
            { label: '{ف}', token: '{ف}', desc: 'Faedah' },
            { label: '{م}', token: '{م}', desc: 'Mubtada' },
            { label: '{خ}', token: '{خ}', desc: 'Khabar' },
            { label: '{ح}', token: '{ح}', desc: 'Hal' },
            { label: '{مص}', token: '{مص}', desc: 'Mashdar' },
            { label: '(مر)', token: '(مر)', desc: 'Marji\'' },
            { label: 'أَيْ', token: 'أَيْ', desc: 'Ay' },
            { label: 'وَهُوَ', token: 'وَهُوَ', desc: 'Wahuwa' }
        ]
    },
    pegon_su: {
        id: 'pegon_su',
        title: 'Pegon Sunda',
        badge: '🌾 Pegon Sunda',
        description: 'Gandul Pesantren Sunda (Jabar)',
        items: [
            { label: '[ari]', token: '[ari]', desc: 'Mubtada' },
            { label: '[eta]', token: '[eta]', desc: 'Khabar' },
            { label: '[dina]', token: '[dina]', desc: 'Fi / Dzorof' },
            { label: '[kalawan]', token: '[kalawan]', desc: 'Bi' },
            { label: '[kalian]', token: '[kalian]', desc: 'Bi / Ma\'a' },
            { label: '[saking]', token: '[saking]', desc: 'Min' },
            { label: '[ti]', token: '[ti]', desc: 'Min' },
            { label: '[mangka]', token: '[mangka]', desc: 'Fa' },
            { label: '[bari]', token: '[bari]', desc: 'Hal' },
            { label: '[halna]', token: '[halna]', desc: 'Hal' },
            { label: '[karana]', token: '[karana]', desc: 'Li / Sabab' },
            { label: '[kana]', token: '[kana]', desc: 'Ila / Maf\'ul' },
            { label: '[tina]', token: '[tina]', desc: '\'An' },
            { label: '[tinangtu]', token: '[tinangtu]', desc: 'Lazim' },
            { label: '[supaya]', token: '[supaya]', desc: 'Kay' },
            { label: '[sakira-kira]', token: '[sakira-kira]', desc: 'Kadar' },
            { label: '[...]', token: '[...]', desc: 'Kurung Siku' },
            { label: '{ف}', token: '{ف}', desc: 'Faedah' },
            { label: '{م}', token: '{م}', desc: 'Mubtada' },
            { label: '{خ}', token: '{خ}', desc: 'Khabar' },
            { label: '{ح}', token: '{ح}', desc: 'Hal' },
            { label: '{مص}', token: '{مص}', desc: 'Mashdar' },
            { label: '(مر)', token: '(مر)', desc: 'Marji\'' },
            { label: 'أَيْ', token: 'أَيْ', desc: 'Ay' },
            { label: 'وَهُوَ', token: 'وَهُوَ', desc: 'Wahuwa' }
        ]
    },
    pegon_jv: {
        id: 'pegon_jv',
        title: 'Pegon Jawa',
        badge: '🌾 Pegon Jawa',
        description: 'Gandul Pesantren Jawa Tradisional',
        items: [
            { label: '[utawi]', token: '[utawi]', desc: 'Mubtada' },
            { label: '[iku]', token: '[iku]', desc: 'Khabar' },
            { label: '[ing dalem]', token: '[ing dalem]', desc: 'Fi / Dzorof' },
            { label: '[kalawan]', token: '[kalawan]', desc: 'Bi' },
            { label: '[saking]', token: '[saking]', desc: 'Min' },
            { label: '[mangka]', token: '[mangka]', desc: 'Fa' },
            { label: '[halé]', token: '[halé]', desc: 'Hal' },
            { label: '[halna]', token: '[halna]', desc: 'Hal' },
            { label: '[kerana]', token: '[kerana]', desc: 'Li / Sabab' },
            { label: '[marang]', token: '[marang]', desc: 'Ila' },
            { label: '[ing]', token: '[ing]', desc: 'Maf\'ul' },
            { label: '[sarta]', token: '[sarta]', desc: 'Ma\'a' },
            { label: '[kaya]', token: '[kaya]', desc: 'Kaf' },
            { label: '[anapun]', token: '[anapun]', desc: 'Amma' },
            { label: '[kelawan]', token: '[kelawan]', desc: 'Bi' },
            { label: '[...]', token: '[...]', desc: 'Kurung Siku' },
            { label: '{ف}', token: '{ف}', desc: 'Faedah' },
            { label: '{م}', token: '{م}', desc: 'Mubtada' },
            { label: '{خ}', token: '{خ}', desc: 'Khabar' },
            { label: '{ح}', token: '{ح}', desc: 'Hal' },
            { label: '{مص}', token: '{مص}', desc: 'Mashdar' },
            { label: '(مر)', token: '(مر)', desc: 'Marji\'' },
            { label: 'أَيْ', token: 'أَيْ', desc: 'Ay' },
            { label: 'وَهُوَ', token: 'وَهُوَ', desc: 'Wahuwa' }
        ]
    }
};

const QuickInsertHelper = ({
    activeMode = 'pegon_id',
    activeField = 'pegon_id',
    onInsert,
    className = ''
}) => {
    // Normalisasi mode aktif
    const normalizedMode = ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'].includes(activeMode)
        ? activeMode
        : activeMode === 'su' ? 'pegon_su'
        : activeMode === 'jv' ? 'pegon_jv'
        : activeMode === 'id' ? 'pegon_id'
        : 'pegon_id';

    const [selectedTab, setSelectedTab] = useState(normalizedMode);

    // Otomatis berpindah saat mode/input aktif berganti
    useEffect(() => {
        setSelectedTab(normalizedMode);
    }, [normalizedMode]);

    const activeConfig = QUICK_INSERT_CONFIG[selectedTab] || QUICK_INSERT_CONFIG.pegon_id;
    const targetField = activeField || selectedTab;

    return (
        <div className={`p-3 bg-muted/30 border border-border rounded-2xl space-y-2.5 transition-all ${className}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>Sisip Cepat → <span className="font-mono text-primary font-bold">{targetField}</span>:</span>
                </span>

                {/* Subtab Pemilih Bantuan */}
                <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg text-[10px]">
                    {Object.values(QUICK_INSERT_CONFIG).map((cfg) => {
                        const isCurrent = selectedTab === cfg.id;
                        return (
                            <button
                                key={cfg.id}
                                type="button"
                                onClick={() => setSelectedTab(cfg.id)}
                                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                                    isCurrent
                                        ? 'bg-card text-foreground shadow-2xs border border-border/60'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                                title={cfg.description}
                            >
                                {cfg.badge}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Daftar Tombol Sisip Cepat */}
            <div className="flex flex-wrap gap-1.5">
                {activeConfig.items.map((item) => (
                    <button
                        key={item.token}
                        type="button"
                        onClick={() => onInsert?.(item.token, targetField)}
                        className="px-2 py-1 bg-card hover:bg-primary/10 hover:border-primary/40 border border-border rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shadow-2xs group"
                        title={`${item.desc ? `[${item.desc}] ` : ''}Klik untuk menyisipkan ${item.token}`}
                    >
                        <span className="font-arabic font-bold text-primary group-hover:scale-105 transition-transform">
                            {item.label}
                        </span>
                        {item.desc && (
                            <span className="text-[9px] text-muted-foreground hidden sm:inline opacity-75">
                                {item.desc}
                            </span>
                        )}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default QuickInsertHelper;
