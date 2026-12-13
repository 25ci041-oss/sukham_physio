import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Clock, MapPin, Phone, Sparkles, Sun } from 'lucide-react';
import { BODY_AREAS, tText } from '../i18n/translations';
import { ClinicPublicInfo, Language } from '../types';
import { formatTime12h } from '../utils/istDate';
import { playGentleChime } from '../utils/soundAndVoice';
import { AnimeDoctor } from './AnimeDoctor';
import { SukhamEmblemSvg } from './SukhamLogo';

interface WelcomeHeroProps {
  lang: Language;
  clinicInfo: ClinicPublicInfo | null;
  onStartBooking: (preselectArea?: string) => void;
  onOpenMyBookings: () => void;
}

const QUICK_RELIEF_AREAS = [
  { key: 'Neck', emoji: '🧣' },
  { key: 'Shoulder', emoji: '💪' },
  { key: 'Lower Back', emoji: '⚡' },
  { key: 'Knee', emoji: '🦵' }
] as const;

export const WelcomeHero: React.FC<WelcomeHeroProps> = ({
  lang,
  clinicInfo,
  onStartBooking,
  onOpenMyBookings
}) => {
  const welcomeSpeech =
    lang === 'ta'
      ? 'வணக்கம்! சுகம் பிசியோ கேருக்கு நல்வரவு!'
      : 'Vanakkam! Welcome to SUKHAM Physio Care!';

  const getAreaLabel = (key: string) => {
    const found = BODY_AREAS.find((b) => b.key === key);
    if (!found) return key;
    return lang === 'ta' ? found.ta : found.en;
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-10"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left Column: Warm Greeting + Anime Doctor + CTA + Visual 3-Step Journey */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.span
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08 }}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-bold text-emerald-800 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              <span>
                {lang === 'ta' ? 'நேரடி ஆன்லைன் முன்பதிவு திறந்துள்ளது' : 'Live Slots Open · Instant Confirmation'}
              </span>
            </motion.span>
          </div>

          {/* Waving Anime Doctor greeting Vanakkam with voice & chime */}
          <AnimeDoctor
            pose="welcome"
            lang={lang}
            messageEn="Vanakkam! Welcome to SUKHAM Physio Care!"
            messageTa="வணக்கம்! சுகம் பிசியோ கேருக்கு நல்வரவு!"
            speechEn={welcomeSpeech}
            speechTa={welcomeSpeech}
            voiceKey="welcome"
            autoSpeak
            compact
          />

          <div className="space-y-3">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-widest text-teal-700 dark:text-teal-300"
            >
              <Sparkles className="h-4 w-4 text-sandal-500" />
              <span>{lang === 'ta' ? 'வணக்கம் 🙏' : 'Vanakkam 🙏'}</span>
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-5xl"
            >
              {lang === 'ta' ? (
                <>
                  உங்கள் வலிக்கு{' '}
                  <span className="bg-gradient-to-r from-teal-600 to-sandal-500 bg-clip-text text-transparent">
                    சுகம் தரும் சிகிச்சை
                  </span>
                </>
              ) : (
                <>
                  Feel Gentle{' '}
                  <span className="bg-gradient-to-r from-teal-600 to-sandal-500 bg-clip-text text-transparent">
                    Relief You Can Feel
                  </span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 }}
              className="max-w-xl text-base text-slate-600 dark:text-slate-300 sm:text-lg"
            >
              {lang === 'ta'
                ? 'உங்கள் வலி உள்ள பகுதியைத் தொட்டு, வசதியான நாளைத் தேர்ந்தெடுத்து சில நொடிகளில் நேரம் முன்பதிவு செய்யுங்கள்.'
                : 'Personalised, one-on-one physiotherapy care. Tap where it hurts, pick your time, and walk in without waiting.'}
            </motion.p>
          </div>

          {/* Primary & Secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                playGentleChime();
                onStartBooking();
              }}
              className="group relative inline-flex min-h-[56px] items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-sandal-500 to-sandal-600 px-8 text-base font-extrabold text-white shadow-lg shadow-sandal-500/25 transition hover:from-sandal-600 hover:to-sandal-700"
            >
              <span>
                {lang === 'ta' ? 'சிகிச்சை நேரம் முன்பதிவு' : 'Book Your Visit Now'}
              </span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </motion.button>

            <button
              type="button"
              onClick={onOpenMyBookings}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-white/90 px-6 text-sm font-bold text-teal-800 shadow-sm transition hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
            >
              <Calendar className="h-4 w-4 text-teal-600" />
              <span>{tText(lang, 'myBookings')}</span>
            </button>
          </motion.div>

          {/* Visual 3-Step Strip (easy for everyone to understand at a glance) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34 }}
            className="grid grid-cols-3 gap-2.5 pt-2 sm:gap-3.5"
          >
            {[
              {
                emoji: '🧍',
                en: 'Tap Pain Area',
                ta: 'வலி பகுதி'
              },
              {
                emoji: '🕒',
                en: 'Pick Time',
                ta: 'நேரம் தேர்வு'
              },
              {
                emoji: '🌿',
                en: 'Feel Better',
                ta: 'நலம் பெறலாம்'
              }
            ].map((item, i) => (
              <div
                key={i}
                className="glass-card flex flex-col items-center justify-center rounded-2xl p-3 text-center sm:p-4"
              >
                <span className="text-2xl sm:text-3xl">{item.emoji}</span>
                <span className="mt-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 sm:text-sm">
                  {lang === 'ta' ? item.ta : item.en}
                </span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right Column: Interactive Animated Sanctuary Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="lg:col-span-5"
        >
          <div className="glass-card relative overflow-hidden rounded-[2rem] p-6 sm:p-7">
            {/* Animated Healing Lotus & Calm Motion Illustration */}
            <div className="relative mx-auto mb-5 flex h-52 w-full items-center justify-center rounded-3xl bg-gradient-to-b from-teal-50/90 via-emerald-50/60 to-sandal-50/60 dark:from-teal-950/60 dark:via-teal-900/30 dark:to-surface-dark">
              {/* Concentric breathing healing circles */}
              <motion.div
                animate={{ scale: [0.9, 1.18, 0.9], opacity: [0.35, 0.12, 0.35] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute h-40 w-40 rounded-full border-2 border-teal-400/50"
              />
              <motion.div
                animate={{ scale: [1, 1.32, 1], opacity: [0.25, 0.08, 0.25] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                className="absolute h-44 w-44 rounded-full bg-teal-300/25"
              />

              {/* Serene Animated Clinic Emblem inside Breathing Aura */}
              <motion.div
                className="relative z-10 flex items-center justify-center"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <SukhamEmblemSvg className="h-36 w-36 drop-shadow-md" />
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.25, 0.85] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                  className="absolute -left-5 top-4 h-3 w-3 rounded-full bg-sandal-400"
                />
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.25, 0.85] }}
                  transition={{ duration: 2.6, repeat: Infinity, delay: 0.5 }}
                  className="absolute -right-5 bottom-6 h-2.5 w-2.5 rounded-full bg-emerald-400"
                />
              </motion.div>
            </div>

            {/* Quick Tap Body Shortcut Chips */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                {lang === 'ta' ? 'உடனே தொடங்க தொட்டுப் பாருங்கள்:' : 'Quick start — tap where it hurts:'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_RELIEF_AREAS.map((area) => (
                  <motion.button
                    key={area.key}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playGentleChime();
                      onStartBooking(area.key);
                    }}
                    className="flex min-h-[46px] items-center justify-between rounded-xl border border-teal-100 bg-white/95 px-3 text-xs font-bold text-slate-700 transition hover:border-sandal-400 hover:bg-sandal-50 dark:border-teal-900 dark:bg-surface-dark dark:text-slate-200"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="text-base">{area.emoji}</span>
                      <span>{getAreaLabel(area.key)}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-sandal-500" />
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Live Clinic Hours & Quick Contact */}
            {clinicInfo && (
              <div className="mt-5 space-y-2 rounded-2xl border border-teal-100/80 bg-surface-light/90 p-3.5 text-xs text-slate-600 dark:border-teal-900/50 dark:bg-surface-dark/70 dark:text-slate-300">
                <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-200">
                  <Clock className="h-4 w-4 text-sandal-500" />
                  <span>{tText(lang, 'clinicHoursTitle')}</span>
                </div>
                <div className="grid grid-cols-1 gap-1 pl-6">
                  {clinicInfo.morningStart && clinicInfo.morningEnd && (
                    <div>
                      ☀️ {tText(lang, 'morningSession')}: {formatTime12h(clinicInfo.morningStart)} –{' '}
                      {formatTime12h(clinicInfo.morningEnd)}
                    </div>
                  )}
                  {clinicInfo.eveningStart && clinicInfo.eveningEnd && (
                    <div>
                      🌙 {tText(lang, 'eveningSession')}: {formatTime12h(clinicInfo.eveningStart)} –{' '}
                      {formatTime12h(clinicInfo.eveningEnd)}
                    </div>
                  )}
                  {!clinicInfo.offDays.includes('SUNDAY') &&
                    clinicInfo.sundayMorningStart &&
                    clinicInfo.sundayMorningEnd && (
                      <div className="flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300">
                        <Sun className="h-3.5 w-3.5 text-sandal-500" />
                        <span>
                          {tText(lang, 'sundayMorningLabel')}: {formatTime12h(clinicInfo.sundayMorningStart)} –{' '}
                          {formatTime12h(clinicInfo.sundayMorningEnd)}
                        </span>
                      </div>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-teal-100 pt-2 pl-6 dark:border-teal-900/50">
                  <a
                    href={`tel:${clinicInfo.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-300"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {clinicInfo.phone}
                  </a>
                  <a
                    href={clinicInfo.mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-sandal-600 hover:underline dark:text-sandal-400"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {tText(lang, 'viewOnMaps')}
                  </a>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
};
