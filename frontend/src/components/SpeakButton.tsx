import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Language } from '../types';
import { speakInstruction, stopSpeaking, VoiceClipKey } from '../utils/soundAndVoice';

interface SpeakButtonProps {
  text: string;
  fallbackEnText?: string;
  lang: Language;
  voiceKey?: VoiceClipKey;
  label?: string;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  fallbackEnText,
  lang,
  voiceKey,
  label
}) => {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [text, lang, voiceKey]);

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speakInstruction({
      text,
      fallbackEnText,
      lang,
      voiceKey,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false)
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={lang === 'ta' ? 'குரலில் கேட்கவும்' : 'Listen to instructions'}
      title={lang === 'ta' ? 'குரலில் கேட்கவும்' : 'Listen'}
      className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3 transition active:scale-95 ${
        speaking
          ? 'border-sandal-500 bg-sandal-500 text-white shadow-md animate-pulse'
          : 'border-teal-200 bg-teal-50/90 text-teal-700 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
      }`}
    >
      {speaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      {label && <span className="text-xs font-bold">{label}</span>}
    </button>
  );
};
