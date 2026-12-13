import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { Language } from '../types';
import { speakInstruction, stopSpeaking, VoiceClipKey } from '../utils/soundAndVoice';
import { SpeakButton } from './SpeakButton';

export type DoctorPose = 'welcome' | 'point' | 'clock' | 'write' | 'proud';

interface AnimeDoctorProps {
  pose: DoctorPose;
  lang: Language;
  messageEn: string;
  messageTa: string;
  speechEn?: string;
  speechTa?: string;
  voiceKey?: VoiceClipKey;
  autoSpeak?: boolean;
  compact?: boolean;
  walkIn?: boolean;
}

export const AnimeDoctor: React.FC<AnimeDoctorProps> = ({
  pose,
  lang,
  messageEn,
  messageTa,
  speechEn,
  speechTa,
  voiceKey,
  autoSpeak = false,
  compact = false,
  walkIn = true
}) => {
  const { voiceGuideEnabled } = useApp();
  const displayMsg = lang === 'ta' ? messageTa : messageEn;
  const spokenText = lang === 'ta' ? speechTa || messageTa : speechEn || messageEn;
  const fallbackEn = speechEn || messageEn;

  useEffect(() => {
    if (!autoSpeak || !voiceGuideEnabled) return;
    const timer = setTimeout(() => {
      speakInstruction({
        text: spokenText,
        fallbackEnText: fallbackEn,
        lang,
        voiceKey,
        isAuto: true
      });
    }, 280);
    return () => {
      clearTimeout(timer);
      stopSpeaking();
    };
  }, [autoSpeak, voiceGuideEnabled, voiceKey, lang, spokenText, fallbackEn]);

  return (
    <motion.div
      key={`${pose}-${displayMsg}`}
      initial={walkIn ? { opacity: 0, x: -36 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ type: 'spring', stiffness: 180, damping: 18 }}
      className={`flex items-center gap-3 rounded-3xl border border-teal-200/80 bg-white/85 p-3 shadow-sm backdrop-blur-md dark:border-teal-800/70 dark:bg-surface-darkCard/90 ${
        compact ? 'sm:p-3.5' : 'sm:p-4'
      }`}
    >
      {/* Animated Anime Physiotherapist SVG */}
      <motion.div
        animate={
          pose === 'proud'
            ? { y: [0, -3, 0] }
            : walkIn
            ? { y: [0, -4, 0, -3, 0], rotate: [0, -2, 2, 0] }
            : { y: [0, -3, 0] }
        }
        transition={{
          duration: pose === 'proud' ? 2.6 : 1.6,
          repeat: pose === 'proud' ? Infinity : 2,
          ease: 'easeInOut'
        }}
        className={`relative shrink-0 ${compact ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'}`}
      >
        <svg viewBox="0 0 120 130" className="h-full w-full overflow-visible" fill="none" aria-label="Anime Doctor Guide">
          {/* Soft floor shadow */}
          <ellipse cx="60" cy="122" rx="30" ry="5" fill="#0F766E" fillOpacity="0.14" />

          {/* Proud aura sparkles when pose === 'proud' */}
          {pose === 'proud' && (
            <>
              <motion.path
                d="M16 24 L19 16 L22 24 L30 27 L22 30 L19 38 L16 30 L8 27 Z"
                fill="#F59342"
                animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.8, repeat: Infinity }}
                style={{ originX: '19px', originY: '27px' }}
              />
              <motion.path
                d="M100 18 L102 12 L104 18 L110 20 L104 22 L102 28 L100 22 L94 20 Z"
                fill="#10B981"
                animate={{ scale: [0.8, 1.25, 0.8], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2.1, repeat: Infinity, delay: 0.4 }}
                style={{ originX: '102px', originY: '20px' }}
              />
            </>
          )}

          {/* Animated walking legs (subtle step motion) */}
          <motion.rect
            x="45"
            y="96"
            width="11"
            height="22"
            rx="5.5"
            fill="#1E3A5F"
            animate={walkIn ? { rotate: [-8, 8, -4, 0] } : undefined}
            transition={{ duration: 0.9 }}
            style={{ originX: '50px', originY: '96px' }}
          />
          <motion.rect
            x="64"
            y="96"
            width="11"
            height="22"
            rx="5.5"
            fill="#1E3A5F"
            animate={walkIn ? { rotate: [8, -8, 4, 0] } : undefined}
            transition={{ duration: 0.9 }}
            style={{ originX: '69px', originY: '96px' }}
          />

          {/* Teal Scrubs + Crisp White Doctor Lab Coat */}
          <path d="M36 62 C36 53 84 53 84 62 L88 102 C88 106 32 106 32 102 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Inner teal collar V */}
          <path d="M48 56 L60 76 L72 56 Z" fill="#0D9488" />
          {/* Coat lapels */}
          <path d="M46 56 L55 76 L44 74 Z" fill="#F1F5F9" />
          <path d="M74 56 L65 76 L76 74 Z" fill="#F1F5F9" />

          {/* Green leaf pocket badge */}
          <circle cx="72" cy="80" r="5" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.2" />
          <path d="M70 82 C70 79 73 77 75 78 C75 81 72 83 70 82 Z" fill="#16A34A" />

          {/* Stethoscope around neck */}
          <path
            d="M44 57 C42 74 50 84 60 84 C70 84 78 74 76 57"
            stroke="#1E3A5F"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="60" cy="86" r="4.2" fill="#E07A38" stroke="#1E3A5F" strokeWidth="1.5" />

          {/* Arms by pose */}
          {pose === 'welcome' && (
            <>
              {/* Left arm relaxed */}
              <path d="M37 64 Q26 78 33 90" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <circle cx="33" cy="91" r="5" fill="#FCD5B5" />
              {/* Right arm waving Vanakkam! */}
              <motion.g
                animate={{ rotate: [0, -16, 10, -14, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ originX: '83px', originY: '64px' }}
              >
                <path d="M83 64 Q98 50 96 36" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                <circle cx="96" cy="34" r="5.8" fill="#FCD5B5" />
              </motion.g>
            </>
          )}

          {pose === 'point' && (
            <>
              <path d="M37 64 Q27 78 34 89" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <circle cx="34" cy="90" r="5" fill="#FCD5B5" />
              {/* Pointing down/forward toward action area */}
              <motion.g
                animate={{ x: [0, 4, 0], y: [0, 4, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path d="M83 64 Q98 76 105 90" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                <circle cx="106" cy="92" r="5.5" fill="#FCD5B5" />
                <text x="99" y="109" fontSize="14">👇</text>
              </motion.g>
            </>
          )}

          {pose === 'clock' && (
            <>
              <path d="M37 64 Q28 78 35 88" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <circle cx="35" cy="89" r="5" fill="#FCD5B5" />
              <motion.g
                animate={{ rotate: [-6, 6, -6] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                style={{ originX: '83px', originY: '64px' }}
              >
                <path d="M83 64 Q96 70 98 54" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                <circle cx="98" cy="52" r="5.5" fill="#FCD5B5" />
                <circle cx="103" cy="40" r="9" fill="#FFF8F1" stroke="#E07A38" strokeWidth="2.2" />
                <path d="M103 35 L103 40 L107 42" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
              </motion.g>
            </>
          )}

          {pose === 'write' && (
            <>
              {/* Holding clipboard */}
              <path d="M37 64 Q28 76 42 82" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <path d="M83 64 Q92 76 76 82" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <rect x="44" y="75" width="32" height="24" rx="4" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
              <line x1="50" y1="83" x2="70" y2="83" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
              <line x1="50" y1="89" x2="65" y2="89" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
              <circle cx="43" cy="83" r="4.5" fill="#FCD5B5" />
              <circle cx="76" cy="83" r="4.5" fill="#FCD5B5" />
            </>
          )}

          {pose === 'proud' && (
            <>
              {/* Confident hands-on-hips / thumbs-up */}
              <path d="M37 64 Q21 76 34 86" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
              <circle cx="35" cy="86" r="5" fill="#FCD5B5" />
              <motion.g
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <path d="M83 64 Q99 66 98 48" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" />
                <circle cx="98" cy="46" r="5.5" fill="#FCD5B5" />
                <text x="92" y="39" fontSize="14">👍</text>
              </motion.g>
            </>
          )}

          {/* Anime Head & Hair */}
          <path d="M36 33 C36 14 84 14 84 33 L82 40 L38 40 Z" fill="#1E293B" />
          {/* Anime side bangs */}
          <circle cx="60" cy="37" r="21" fill="#FCD5B5" />
          <path d="M38 30 C44 19 60 17 75 23 C79 25 82 29 82 34 C74 28 65 25 56 28 C48 26 42 29 38 34 Z" fill="#1E293B" />

          {/* Rosy warm cheeks */}
          <ellipse cx="47" cy="43" rx="4" ry="2.3" fill="#FB923C" fillOpacity="0.45" />
          <ellipse cx="73" cy="43" rx="4" ry="2.3" fill="#FB923C" fillOpacity="0.45" />

          {/* Expressive Anime Eyes */}
          {pose === 'proud' || pose === 'welcome' ? (
            <>
              <ellipse cx="51" cy="37" rx="3.2" ry="4" fill="#0F172A" />
              <ellipse cx="69" cy="37" rx="3.2" ry="4" fill="#0F172A" />
              <circle cx="50" cy="35.5" r="1.3" fill="#FFFFFF" />
              <circle cx="68" cy="35.5" r="1.3" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <ellipse cx="51" cy="37" rx="3" ry="3.8" fill="#0F172A" />
              <ellipse cx="69" cy="37" rx="3" ry="3.8" fill="#0F172A" />
              <circle cx="50" cy="35.5" r="1.2" fill="#FFFFFF" />
              <circle cx="68" cy="35.5" r="1.2" fill="#FFFFFF" />
            </>
          )}

          {/* Friendly Doctor Smile */}
          <path d="M54 46 Q60 52 66 46" stroke="#9A3412" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </svg>
      </motion.div>

      {/* Speech Bubble + Sound Trigger */}
      <div className="flex flex-1 items-center justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            {lang === 'ta' ? '🩺 மருத்துவர் பாஸ்கர்' : '🩺 Dr. Baskar · MPT (Ortho)'}
          </div>
          <p className="text-sm font-bold leading-snug text-slate-800 dark:text-slate-100 sm:text-base">
            {displayMsg}
          </p>
        </div>

        <SpeakButton text={spokenText} fallbackEnText={fallbackEn} lang={lang} voiceKey={voiceKey} />
      </div>
    </motion.div>
  );
};
