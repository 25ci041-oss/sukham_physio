import React, { createContext, useContext, useEffect, useState } from 'react';
import { ClinicPublicInfo, Language } from '../types';
import { api } from '../utils/api';
import { stopSpeaking } from '../utils/soundAndVoice';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  voiceGuideEnabled: boolean;
  toggleVoiceGuide: () => void;
  clinicInfo: ClinicPublicInfo | null;
  refreshClinicInfo: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('sukham_lang');
    return saved === 'ta' ? 'ta' : 'en';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('sukham_theme');
    return saved === 'dark';
  });

  const [voiceGuideEnabled, setVoiceGuideEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('sukham_voice_guide');
    return saved !== 'off';
  });

  const [clinicInfo, setClinicInfo] = useState<ClinicPublicInfo | null>(null);

  useEffect(() => {
    localStorage.setItem('sukham_lang', lang);
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('sukham_theme', darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const refreshClinicInfo = async () => {
    try {
      const info = await api.getClinicInfo();
      setClinicInfo(info);
    } catch {
      // Retry once after brief delay in case backend was cold-starting
      window.setTimeout(async () => {
        try {
          const info = await api.getClinicInfo();
          setClinicInfo(info);
        } catch {
          // Handled gracefully in pages that require clinic info
        }
      }, 3000);
    }
  };

  useEffect(() => {
    refreshClinicInfo();
  }, []);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'ta' : 'en'));
  const toggleDarkMode = () => setDarkMode((prev) => !prev);
  const toggleVoiceGuide = () => {
    setVoiceGuideEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('sukham_voice_guide', next ? 'on' : 'off');
      if (!next) stopSpeaking();
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        darkMode,
        toggleDarkMode,
        voiceGuideEnabled,
        toggleVoiceGuide,
        clinicInfo,
        refreshClinicInfo
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
