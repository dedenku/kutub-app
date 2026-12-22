import React, { createContext, useEffect, useState, useRef, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { appConfig } from '../config/app-config';
import { useAuth } from './AuthContext';
import {
  buildFlashcardPointer,
  fetchUserFlashcards,
  loadLocalFlashcards,
  saveLocalFlashcards,
  saveUserFlashcards,
} from '../utils/flashcardService';

export const AppContext = createContext();

const defaultSettings = {
  ...appConfig.defaultFeatures,
  ...appConfig.defaultTextSettings
};

// Function to apply settings to the DOM
const applySettingsToDOM = (settings) => {
  document.documentElement.style.setProperty('--arabic-font-size', `${settings.arabicSize}rem`);
  document.documentElement.style.setProperty('--tooltip-font-size', `${settings.tooltipSize}rem`);
  document.documentElement.style.setProperty('--arabic-line-height', settings.lineHeight);
  document.documentElement.style.setProperty('--paragraph-spacing', `${settings.paragraphSpacing || 2.25}rem`);
  document.documentElement.style.setProperty('--word-spacing', `${settings.wordSpacing}rem`);
  document.documentElement.style.setProperty('--irab-font-size', `${settings.irabSize}rem`);
  document.documentElement.style.setProperty('--full-translation-size', `${settings.fullTranslationSize || 1.05}rem`);
  
  // Calculate nga-logat size proportional to arabic size using simbolLogatSizeScale
  const symbolScale = settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : (appConfig.defaultTextSettings.simbolLogatSizeScale || 0.6);
  const ngaLogatSize = settings.arabicSize * symbolScale;
  document.documentElement.style.setProperty('--ngalogat-font-size', `${ngaLogatSize}rem`);

  // Calculate pegon size proportional to arabic size scaling factor but keeping its base setting
  const arabicScale = settings.arabicSize / defaultSettings.arabicSize;
  const pegonRelSize = (settings.pegonSize || 0.9) * arabicScale;
  document.documentElement.style.setProperty('--pegon-font-size', `${pegonRelSize}rem`);

  // Accordion text sizes
  document.documentElement.style.setProperty('--accordion-title-size', settings.accordionTitleSize);
  document.documentElement.style.setProperty('--accordion-content-size', settings.accordionContentSize);

  // Font Family
  if (settings.arabicFontFamily) {
    document.documentElement.style.setProperty('--arabic-font-family', settings.arabicFontFamily);
  } else {
    document.documentElement.style.setProperty('--arabic-font-family', '"Noto Naskh Arabic", serif');
  }

  // Layout Spacing
  document.documentElement.style.setProperty('--toast-padding-top', appConfig.layout.pt_toast);
  document.documentElement.style.setProperty('--translation-margin-top', settings.translationMarginTop || (appConfig.defaultTextSettings?.translationMarginTop || '0.75rem'));
  document.documentElement.style.setProperty('--translation-margin-bottom', settings.translationMarginBottom || (appConfig.defaultTextSettings?.translationMarginBottom || '1rem'));
  document.documentElement.style.setProperty('--translation-line-height', settings.translationLineHeight || (appConfig.defaultTextSettings?.translationLineHeight || 1.3));
  document.documentElement.style.setProperty('--toast-margin-bottom', appConfig.layout.mb_toast);
  document.documentElement.style.setProperty('--word-hover-pt', appConfig.layout.pt_hover);
  document.documentElement.style.setProperty('--word-hover-pb', appConfig.layout.pb_hover);

  // Pegon Spacing
  document.documentElement.style.setProperty('--pegon-translate-y', settings.pegonTranslateY || (appConfig.defaultTextSettings?.pegonTranslateY || '-0.25rem'));
  document.documentElement.style.setProperty('--pegon-margin-bottom', settings.pegonMarginBottom || (appConfig.defaultTextSettings?.pegonMarginBottom || '0.15rem'));

  // Row Divider Setting (Garis Hairline Antar-Baris)
  const isRowDividerActive = settings.showRowDivider !== undefined ? settings.showRowDivider : (appConfig.defaultTextSettings?.showRowDivider || false);
  document.documentElement.style.setProperty('--row-divider', isRowDividerActive ? '1px solid hsl(var(--border) / 0.45)' : 'none');
  document.documentElement.style.setProperty('--row-divider-pb', isRowDividerActive ? '1.25rem' : '0');
};

export const AppProvider = ({ children }) => {
  const { user } = useAuth();
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  const [themeColor, setThemeColor] = useLocalStorage('themeColor', appConfig?.defaultFeatures?.themeColor || 'green');
  // completedLessons can be an object { [bookSlug]: [chapterIds] } or array for legacy
  const [completedLessonsData, setCompletedLessonsData] = useLocalStorage('completedLessonsMap', {});
  const [lastReadData, setLastReadData] = useLocalStorage('lastReadHistory', {});
  const [settings, setSettings] = useLocalStorage('kutubAppSettings', defaultSettings);
  const [systemConfig, setSystemConfig] = useState(appConfig);
  const [flashcards, setFlashcardsState] = useState([]);
  const [isFlashcardsLoaded, setIsFlashcardsLoaded] = useState(false);
  const syncTimerRef = useRef(null);

  // Muat pointer flashcard per user.id (cache lokal instan + sinkronisasi Supabase)
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setFlashcardsState([]);
      setIsFlashcardsLoaded(false);
      return;
    }

    const cached = loadLocalFlashcards(user.id);
    setFlashcardsState(cached);

    fetchUserFlashcards(user.id).then(({ cards }) => {
      if (cancelled) return;
      const resolved = Array.isArray(cards) ? cards : [];
      setFlashcardsState(resolved);
      setIsFlashcardsLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Bersihkan timer sync saat unmount
  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const persistFlashcards = useCallback((nextCards) => {
    if (!user?.id) return;
    saveLocalFlashcards(user.id, nextCards);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      saveUserFlashcards(user.id, nextCards);
    }, 600);
  }, [user?.id]);

  const setFlashcards = useCallback((updater) => {
    setFlashcardsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const normalized = Array.isArray(next) ? next : [];
      persistFlashcards(normalized);
      return normalized;
    });
  }, [persistFlashcards]);

  const addFlashcard = useCallback((pointerInput) => {
    if (!user?.id || !pointerInput?.bookSlug || !pointerInput?.chapterSlug) return null;
    const pointer = pointerInput.id ? pointerInput : buildFlashcardPointer(pointerInput);
    setFlashcards((prev) => {
      if (prev.some((c) => c.id === pointer.id)) return prev;
      return [pointer, ...prev];
    });
    return pointer;
  }, [user?.id, setFlashcards]);

  const removeFlashcard = useCallback((cardId) => {
    if (!cardId) return;
    setFlashcards((prev) => prev.filter((c) => c.id !== cardId));
  }, [setFlashcards]);

  const updateFlashcard = useCallback((cardId, metrics) => {
    if (!cardId) return;
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, ...metrics } : c))
    );
  }, [setFlashcards]);

  const isWordInFlashcards = useCallback((cardId) => {
    if (!cardId) return false;
    return flashcards.some((c) => c.id === cardId);
  }, [flashcards]);

  // Apply theme & accent color on initial load and when they change
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove(theme === 'light' ? 'dark' : 'light');
    root.classList.add(theme);

    // Apply Shadcn color theme preset
    const themeColors = ['theme-neutral', 'theme-blue', 'theme-green', 'theme-orange', 'theme-red', 'theme-rose', 'theme-violet', 'theme-yellow'];
    root.classList.remove(...themeColors);

    const activeThemeColor = themeColor || appConfig?.defaultFeatures?.themeColor || 'green';
    if (activeThemeColor && activeThemeColor !== 'neutral') {
      root.classList.add(`theme-${activeThemeColor}`);
    }
  }, [theme, themeColor]);

  // Apply display settings on initial load and when they change
  useEffect(() => {
    applySettingsToDOM(settings);
  }, [settings]);

  // Set App Name to Document Title
  useEffect(() => {
    document.title = appConfig.appName;
  }, []);

  // Background sync setelan sistem dari Supabase (non-blocking)
  useEffect(() => {
    import('../utils/adminService').then(({ fetchSystemConfig }) => {
      fetchSystemConfig().then(cloudConfig => {
        if (cloudConfig) {
          setSystemConfig(prev => ({
            ...prev,
            ...cloudConfig,
            quizConfig: {
              ...(prev.quizConfig || appConfig.quizConfig),
              ...(cloudConfig.quizConfig || {}),
              erabLevels: {
                ...(prev.quizConfig?.erabLevels || appConfig.quizConfig?.erabLevels),
                ...(cloudConfig.quizConfig?.erabLevels || {}),
              },
              erabSubModes: {
                basic: {
                  ...(prev.quizConfig?.erabSubModes?.basic || appConfig.quizConfig?.erabSubModes?.basic),
                  ...(cloudConfig.quizConfig?.erabSubModes?.basic || {}),
                },
                intermediate: {
                  ...(prev.quizConfig?.erabSubModes?.intermediate || appConfig.quizConfig?.erabSubModes?.intermediate),
                  ...(cloudConfig.quizConfig?.erabSubModes?.intermediate || {}),
                },
                advanced: {
                  ...(prev.quizConfig?.erabSubModes?.advanced || appConfig.quizConfig?.erabSubModes?.advanced),
                  ...(cloudConfig.quizConfig?.erabSubModes?.advanced || {}),
                },
                jumlah: {
                  ...(prev.quizConfig?.erabSubModes?.jumlah || appConfig.quizConfig?.erabSubModes?.jumlah),
                  ...(cloudConfig.quizConfig?.erabSubModes?.jumlah || {}),
                },
              },
              erabLanguagePolicy: {
                ...(prev.quizConfig?.erabLanguagePolicy || appConfig.quizConfig?.erabLanguagePolicy),
                ...(cloudConfig.quizConfig?.erabLanguagePolicy || {}),
              },
            },
          }));
          if (cloudConfig.appName) {
            document.title = cloudConfig.appName;
          }
        }
      }).catch(() => {});
    }).catch(() => {});
  }, []);

  // Ensure new default settings are merged
  useEffect(() => {
    setSettings(prev => ({
      ...defaultSettings,
      ...prev
    }));
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  // Tandai pelajaran selesai secara idempoten (hanya menambah, tidak menghapus)
  const markLessonComplete = (bookSlugOrLessonId, optionalLessonId) => {
    let bookSlug = 'matan-taqrib';
    let lessonId = bookSlugOrLessonId;

    if (optionalLessonId) {
      bookSlug = bookSlugOrLessonId;
      lessonId = optionalLessonId;
    }
    if (!lessonId) return;

    setCompletedLessonsData(prev => {
      const currentList = Array.isArray(prev[bookSlug]) ? prev[bookSlug] : [];
      if (currentList.includes(lessonId)) return prev;
      return {
        ...prev,
        [bookSlug]: [...currentList, lessonId]
      };
    });
  };

  // Multi-kitab compatible toggle lesson complete
  const toggleLessonComplete = (bookSlugOrLessonId, optionalLessonId) => {
    let bookSlug = 'matan-taqrib';
    let lessonId = bookSlugOrLessonId;

    if (optionalLessonId) {
        bookSlug = bookSlugOrLessonId;
        lessonId = optionalLessonId;
    }

    setCompletedLessonsData(prev => {
      const currentList = Array.isArray(prev[bookSlug]) ? prev[bookSlug] : [];
      const updatedList = currentList.includes(lessonId)
        ? currentList.filter(id => id !== lessonId)
        : [...currentList, lessonId];
      
      return {
        ...prev,
        [bookSlug]: updatedList
      };
    });
  };

  const isLessonCompleted = (bookSlug, lessonId) => {
    if (!bookSlug || !lessonId) return false;
    const list = completedLessonsData[bookSlug];
    return Array.isArray(list) && list.includes(lessonId);
  };

  const saveLastRead = (bookSlug, chapterTitle, chapterId) => {
    if (!bookSlug || !chapterTitle) return;
    setLastReadData(prev => ({
      ...prev,
      [bookSlug]: {
        chapterTitle,
        chapterId: chapterId || chapterTitle.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(),
        updatedAt: Date.now()
      }
    }));
  };

  const getLastRead = (bookSlug) => {
    return lastReadData[bookSlug] || null;
  };

  const resetProgress = () => {
    localStorage.removeItem('theme');
    localStorage.removeItem('completedLessons');
    localStorage.removeItem('completedLessonsMap');
    localStorage.removeItem('lastReadHistory');
    localStorage.removeItem('kutubAppSettings');
    localStorage.removeItem('soroganAppSettings');
    localStorage.removeItem('hasSeenTutorial');
    window.location.reload();
  };

  const updateSettings = (newSettings) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      return updated;
    });
  };

  const [lastReset, setLastReset] = React.useState(Date.now());

  const resetSettings = () => {
    setSettings(prev => {
      const updated = {
        ...defaultSettings,
        showRowDivider: false,
        // Pertahankan styling tampilan garis pembatas (ketebalan & warna) dari Pengaturan Umum
        rowDividerThickness: prev.rowDividerThickness || appConfig.defaultTextSettings?.rowDividerThickness || '1px',
        rowDividerColor: prev.rowDividerColor || appConfig.defaultTextSettings?.rowDividerColor || 'border',
      };
      try {
        localStorage.setItem('kutubAppSettings', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
    setLastReset(Date.now());
  };

  const arabicNumeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';
  const setArabicNumeralPreference = (pref) => {
    updateSettings({ arabicNumeralPreference: pref });
  };

  const showRowDivider = settings.showRowDivider !== undefined 
    ? Boolean(settings.showRowDivider) 
    : Boolean(appConfig.defaultTextSettings?.showRowDivider || appConfig.defaultFeatures?.showRowDivider || false);

  const setShowRowDivider = (val) => {
    updateSettings({ showRowDivider: Boolean(val) });
  };

  // Ketebalan garis hairline: '1px' | '1.5px' | '2px' (default '1px')
  const rowDividerThickness = settings.rowDividerThickness || appConfig.defaultTextSettings?.rowDividerThickness || '1px';
  const setRowDividerThickness = (val) => updateSettings({ rowDividerThickness: val });

  // Warna garis hairline: 'border' | 'foreground' | 'primary' (default 'border')
  const rowDividerColor = settings.rowDividerColor || appConfig.defaultTextSettings?.rowDividerColor || 'border';
  const setRowDividerColor = (val) => updateSettings({ rowDividerColor: val });

  const value = {
    theme,
    setTheme,
    toggleTheme,
    themeColor,
    setThemeColor,
    arabicNumeralPreference,
    setArabicNumeralPreference,
    showRowDivider,
    setShowRowDivider,
    rowDividerThickness,
    setRowDividerThickness,
    rowDividerColor,
    setRowDividerColor,
    completedLessons: completedLessonsData,
    toggleLessonComplete,
    markLessonComplete,
    isLessonCompleted,
    saveLastRead,
    getLastRead,
    lastReadHistory: lastReadData,
    resetProgress,
    settings,
    updateSettings,
    resetSettings,
    lastReset,
    flashcards,
    isFlashcardsLoaded,
    setFlashcards,
    addFlashcard,
    removeFlashcard,
    updateFlashcard,
    isWordInFlashcards,
    systemConfig,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};
