import React, { useMemo, useEffect } from 'react';

const LearningToolbar = ({
  settings,
  updateSettings,
  onReset,
  isSettingsOpen,
  setSettingsOpen,
  lessonData,
  showFullTranslation,
  setShowFullTranslation,
  onOpenAdvancedSettings
}) => {

  const handleHarakatModeToggle = () => {
    const newIsHarakatMode = !settings.isHarakatMode;
    updateSettings({
      isHarakatMode: newIsHarakatMode,
      showAllHarakat: newIsHarakatMode ? settings.showAllHarakat : false
    });
  };

  const handleTranslationModeToggle = () => {
    const newIsTranslationMode = !settings.isTranslationMode;
    const isPegon = (settings.translationLang || 'indonesia').startsWith('pegon_');
    updateSettings({
      isTranslationMode: newIsTranslationMode,
      showAllTranslations: newIsTranslationMode ? settings.showAllTranslations : false,
      isPegonMode: isPegon ? newIsTranslationMode : false,
      showAllPegon: isPegon ? (newIsTranslationMode ? settings.showAllTranslations : false) : false
    });
  };

  const hasNgaLogatData = useMemo(() => {
    return lessonData?.textData?.some(paragraph =>
      paragraph.some(wordData => wordData.simbol_logat && wordData.simbol_logat.length > 0)
    );
  }, [lessonData]);

  const translationAvailability = useMemo(() => {
    if (!lessonData?.textData) {
      return { indonesia: true, pegon_id: true, pegon_su: false, pegon_jv: false };
    }
    let hasLatin = false;
    let hasPegonId = false;
    let hasPegonSu = false;
    let hasPegonJv = false;

    for (const paragraph of lessonData.textData) {
      for (const word of paragraph) {
        if (word.terjemahan && String(word.terjemahan).trim()) hasLatin = true;
        if ((word.pegon_id && String(word.pegon_id).trim()) || (word.pegon && String(word.pegon).trim())) hasPegonId = true;
        if (word.pegon_su && String(word.pegon_su).trim()) hasPegonSu = true;
        if (word.pegon_jv && String(word.pegon_jv).trim()) hasPegonJv = true;
      }
    }

    return {
      indonesia: hasLatin,
      pegon_id: hasPegonId,
      pegon_su: hasPegonSu,
      pegon_jv: hasPegonJv
    };
  }, [lessonData]);

  // Otomatis berpindah kembali ke terjemah yang tersedia jika pilihan saat ini tidak tersedia pada bab ini
  useEffect(() => {
    if (!lessonData?.textData) return;
    const currentLang = settings.translationLang || 'indonesia';

    if (!translationAvailability[currentLang]) {
      let fallbackLang = 'indonesia';
      if (translationAvailability.indonesia) fallbackLang = 'indonesia';
      else if (translationAvailability.pegon_id) fallbackLang = 'pegon_id';
      else if (translationAvailability.pegon_su) fallbackLang = 'pegon_su';
      else if (translationAvailability.pegon_jv) fallbackLang = 'pegon_jv';

      const isPegon = fallbackLang.startsWith('pegon_');
      updateSettings({
        translationLang: fallbackLang,
        isPegonMode: isPegon ? settings.isTranslationMode : false
      });
    }
  }, [lessonData, translationAvailability, settings.translationLang]);

  // Tombol Toggle Interaktif Teks
  const interactiveButtons = [
    {
      id: 'harakat',
      isActive: settings.isHarakatMode,
      onClick: handleHarakatModeToggle,
      label: 'Harakat',
      desc: 'Klik per kata',
      icon: <span className="font-arabic text-xl">{settings.isHarakatMode ? 'حَ' : 'ح'}</span>
    },
    {
      id: 'terjemahan',
      isActive: settings.isTranslationMode,
      onClick: handleTranslationModeToggle,
      label: 'Terjemah',
      desc: 'Klik per kata',
      icon: (
        <div className="relative w-6 h-6 flex items-center justify-center">
          <span className="font-bold text-lg">T</span>
          {!settings.isTranslationMode && <div className="absolute inset-0 w-full h-[2px] bg-red-500 rotate-45 top-1/2 -translate-y-1/2 rounded-full z-10"></div>}
        </div>
      )
    }
  ];

  if (hasNgaLogatData) {
    interactiveButtons.push({
      id: 'ngalogat',
      isActive: settings.isNgaLogatMode,
      onClick: () => updateSettings({ isNgaLogatMode: !settings.isNgaLogatMode, showAllNgaLogat: settings.isNgaLogatMode ? false : settings.showAllNgaLogat }),
      label: 'Simbol Logat',
      desc: 'Klik per kata',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" className="pointer-events-none">
          {settings.isNgaLogatMode ? (
            <g className="font-arabic">
              {/* Mim on the right (x=17), preceding Ain in Arabic RTL order */}
              <text x="17" y="9" textAnchor="middle" fontSize="0.65rem" fontWeight="bold" fill="currentColor">م</text>
              <text x="9" y="19" textAnchor="middle" fontSize="1.25rem" fill="currentColor">ع</text>
            </g>
          ) : (
            <text x="50%" y="17" textAnchor="middle" className="font-arabic" fontSize="1.4rem" fill="currentColor">ع</text>
          )}
        </svg>
      )
    });
  }

  // Cek apakah ada Full Translation
  if (lessonData?.fullTranslation) {
    interactiveButtons.push({
      id: 'fulltrans',
      isActive: showFullTranslation,
      onClick: () => setShowFullTranslation(s => !s),
      label: 'Terjemah Utuh',
      desc: 'Paragraf utuh',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
          <path d="M2.5 0A2.5 2.5 0 0 0 0 2.5v11A2.5 2.5 0 0 0 2.5 16h11a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 13.5 0zM1 2.5A1.5 1.5 0 0 1 2.5 1h11A1.5 1.5 0 0 1 15 2.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 13.5z" />
          <path d="M2 12h12v1h-12zm2-3h8v1h-8zm-2-3h12v1h-12zm2-3h8v1h-8z" />
        </svg>
      )
    });
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* 1. Mode Interaksi Teks Utama */}
      <div>
        <div className="grid grid-cols-2 gap-2">
          {interactiveButtons.map(btn => (
            <button
              key={btn.id}
              id={`tour-${btn.id === 'terjemahan' ? 'translation' : btn.id === 'fulltrans' ? 'show-all' : btn.id}`}
              onClick={btn.onClick}
              title={btn.desc}
              className={`flex flex-col items-center p-2 rounded-lg border transition-all duration-200 ${btn.isActive
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-input bg-background text-foreground/80 hover:bg-accent hover:text-accent-foreground'
                }`}
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center mb-1 ${btn.isActive ? 'text-primary' : 'text-foreground/70 shadow-sm border border-border bg-background'}`}>
                {btn.icon}
              </div>
              <span className="text-[11px] font-semibold text-center leading-tight">{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Pemilihan Bahasa Terjemah Per Kata */}
      <div className="w-full">
        <label htmlFor="translation-lang-select" className="block text-xs font-semibold text-muted-foreground mb-2">
          Bahasa Terjemah Per Kata
        </label>
        <div className="relative">
          <select
            id="translation-lang-select"
            value={settings.translationLang || 'indonesia'}
            onChange={(e) => {
              const selectedLang = e.target.value;
              const isPegon = selectedLang.startsWith('pegon_');
              updateSettings({
                translationLang: selectedLang,
                isPegonMode: isPegon ? settings.isTranslationMode : false
              });
            }}
            className="w-full appearance-none bg-background border border-input text-foreground text-sm rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-ring transition-colors font-medium"
          >
            <option value="indonesia" disabled={!translationAvailability.indonesia}>
              Indonesia (Latin) {!translationAvailability.indonesia ? '(Belum Ada)' : ''}
            </option>
            <option value="pegon_id" disabled={!translationAvailability.pegon_id}>
              إندونيسيا (Pegon Indonesia) {!translationAvailability.pegon_id ? '(Belum Ada)' : ''}
            </option>
            <option value="pegon_su" disabled={!translationAvailability.pegon_su}>
              سوندا (Pegon Sunda) {!translationAvailability.pegon_su ? '(Belum Ada)' : ''}
            </option>
            <option value="pegon_jv" disabled={!translationAvailability.pegon_jv}>
              جاوا (Pegon Jawa) {!translationAvailability.pegon_jv ? '(Belum Ada)' : ''}
            </option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-muted-foreground">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
      </div>

      {/* 3. Pemilihan Tipografi Arab */}
      <div className="w-full">
        <label htmlFor="arabic-font-select" className="block text-xs font-semibold text-muted-foreground mb-2">
          Gaya Huruf Arab
        </label>
        <div className="relative">
          <select
            id="arabic-font-select"
            value={settings.arabicFontFamily || '"Noto Naskh Arabic", serif'}
            onChange={(e) => updateSettings({ arabicFontFamily: e.target.value })}
            className="w-full appearance-none bg-background border border-input text-foreground text-sm rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-ring transition-colors font-medium"
          >
            <option value='"Noto Naskh Arabic", serif'>Noto Naskh (Standar)</option>
            <option value='"Amiri", serif'>Amiri (Klasik)</option>
            <option value='"Lateef", serif'>Lateef (Lugas)</option>
            <option value='"Scheherazade New", serif'>Scheherazade (Tebal)</option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-muted-foreground">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
      </div>

      {/* 3. Tombol Menuju Pengaturan Lanjut */}
      <div className="w-full">
        <button
          id="tour-settings"
          onClick={onOpenAdvancedSettings}
          className="w-full flex items-center justify-center gap-2 p-3 text-sm font-medium text-foreground bg-secondary hover:bg-secondary/80 border border-border rounded-lg transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492zM5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0z" />
            <path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52l-.094-.319zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115l.094-.319z" />
          </svg>
          Pengaturan Lanjutan
        </button>
      </div>
    </div>
  );
};

export default LearningToolbar;
