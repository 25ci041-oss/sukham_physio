import React from 'react';
import { Moon, Sun, Languages, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TopControls: React.FC = () => {
  const { lang, toggleLang, darkMode, toggleDarkMode, voiceGuideEnabled, toggleVoiceGuide } = useApp();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={toggleVoiceGuide}
        aria-label={voiceGuideEnabled ? 'Mute voice guide' : 'Enable voice guide'}
        title={voiceGuideEnabled ? 'Voice Guide: ON' : 'Voice Guide: OFF'}
        className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border transition ${
          voiceGuideEnabled
            ? 'border-teal-200/80 bg-teal-50/90 text-teal-700 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
            : 'border-slate-200 bg-white/90 text-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-surface-darkCard'
        }`}
      >
        {voiceGuideEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>

      <button
        type="button"
        onClick={toggleLang}
        aria-label="Toggle English or Tamil"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200/80 bg-white/90 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/50"
      >
        <Languages className="h-4 w-4 text-teal-600 dark:text-teal-400" />
        <span>{lang === 'en' ? 'தமிழ்' : 'English'}</span>
      </button>

      <button
        type="button"
        onClick={toggleDarkMode}
        aria-label="Toggle dark or light mode"
        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-teal-200/80 bg-white/90 text-teal-800 transition hover:bg-teal-50 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/50"
      >
        {darkMode ? <Sun className="h-4 w-4 text-sandal-400" /> : <Moon className="h-4 w-4 text-teal-700" />}
      </button>
    </div>
  );
};
