import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sun,
  Moon,
  User,
  UserCheck
} from 'lucide-react';
import { AnimeCelebration } from '../components/AnimeCelebration';
import { AnimeDoctor, DoctorPose } from '../components/AnimeDoctor';
import { BodyMapSvg } from '../components/BodyMapSvg';
import { CalmPhysioBackground } from '../components/CalmPhysioBackground';
import { Footer } from '../components/Footer';
import { MyBookingsModal } from '../components/MyBookingsModal';
import { SpeakButton } from '../components/SpeakButton';
import { SukhamLogo } from '../components/SukhamLogo';
import { TopControls } from '../components/TopControls';
import { WelcomeHero } from '../components/WelcomeHero';
import { useApp } from '../context/AppContext';
import { tText, translateBodyArea } from '../i18n/translations';
import { DaySlotsResponse, PublicAppointment, SlotItem } from '../types';
import { api, ApiError } from '../utils/api';
import { playAnimeFanfare, playGentleChime, speakInstruction, VoiceClipKey } from '../utils/soundAndVoice';
import {
  addDays,
  buildGoogleCalendarUrl,
  formatDateDisplay,
  formatDateParts,
  formatTime12h,
  getDayOfWeekKey,
  getTodayIst,
  normalizePhoneInput
} from '../utils/istDate';

const TOTAL_STEPS = 4;
const DEFAULT_SESSION_MINUTES = 30;

export const BookingPage: React.FC = () => {
  const { lang, clinicInfo, voiceGuideEnabled } = useApp();

  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [step, setStep] = useState<number>(1);
  const [problemArea, setProblemArea] = useState<string>('');
  const [customOtherArea, setCustomOtherArea] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIst());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [autoFilledName, setAutoFilledName] = useState<boolean>(false);
  const [description, setDescription] = useState<string>('');
  const [consent, setConsent] = useState<boolean>(false);

  const [slotsData, setSlotsData] = useState<DaySlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [slotsSlowNotice, setSlotsSlowNotice] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmedAppt, setConfirmedAppt] = useState<PublicAppointment | null>(null);
  const [lookupOpen, setLookupOpen] = useState<boolean>(false);

  const dateStripRef = useRef<HTMLDivElement | null>(null);
  const slotsReqSeqRef = useRef<number>(0);
  const slotsDateRef = useRef<string>('');
  const langRef = useRef(lang);
  langRef.current = lang;

  const upcomingDates = useMemo(() => {
    const today = getTodayIst();
    return Array.from({ length: 21 }, (_, idx) => addDays(today, idx));
  }, []);

  useEffect(() => {
    if (!clinicInfo) return;
    if (clinicInfo.offDays.includes(getDayOfWeekKey(selectedDate))) {
      const firstOpen = upcomingDates.find((d) => !clinicInfo.offDays.includes(getDayOfWeekKey(d)));
      if (firstOpen) setSelectedDate(firstOpen);
    }
  }, [clinicInfo, upcomingDates, selectedDate]);

  const fetchSlots = useCallback(async (forceSpinner = false) => {
    const reqId = ++slotsReqSeqRef.current;
    const hasMatchingDate = !forceSpinner && slotsDateRef.current === selectedDate;
    if (!hasMatchingDate) {
      setSlotsLoading(true);
    }
    setSlotsError('');
    setSlotsSlowNotice(false);
    const slowTimer = window.setTimeout(() => {
      if (slotsReqSeqRef.current === reqId) {
        setSlotsSlowNotice(true);
      }
    }, 4500);

    const loadWithSingleRetry = async (): Promise<DaySlotsResponse> => {
      try {
        return await api.getSlots(selectedDate, DEFAULT_SESSION_MINUTES);
      } catch (err) {
        const retryable =
          err instanceof ApiError &&
          (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504);
        if (!retryable) throw err;
        await new Promise((resolve) => window.setTimeout(resolve, 2500));
        return api.getSlots(selectedDate, DEFAULT_SESSION_MINUTES);
      }
    };

    try {
      const data = await loadWithSingleRetry();
      if (slotsReqSeqRef.current === reqId) {
        slotsDateRef.current = data.date;
        setSlotsData(data);
        setSlotsError('');
      }
    } catch (err) {
      if (slotsReqSeqRef.current === reqId) {
        slotsDateRef.current = '';
        setSlotsData(null);
        setSlotsError(err instanceof ApiError ? err.message : tText(langRef.current, 'slotsLoadError'));
      }
    } finally {
      window.clearTimeout(slowTimer);
      if (slotsReqSeqRef.current === reqId) {
        setSlotsSlowNotice(false);
        setSlotsLoading(false);
      }
    }
  }, [selectedDate]);

  useEffect(() => {
    if (step === 2 || step === 3) {
      fetchSlots();
    }
  }, [step, fetchSlots]);

  useEffect(() => {
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setAutoFilledName(false);
      return;
    }
    let active = true;
    api
      .lookupByPhone(phone)
      .then((res) => {
        if (active && res.foundPatient && res.patientName) {
          setName((prev) => (prev.trim() === '' || autoFilledName ? res.patientName! : prev));
          setAutoFilledName(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [phone]);

  const effectiveProblemArea =
    problemArea === 'Other' ? customOtherArea.trim() || 'Other' : problemArea;

  const canProceed = () => {
    if (step === 1) {
      if (!problemArea) return false;
      if (problemArea === 'Other' && customOtherArea.trim().length < 2) return false;
      return true;
    }
    if (step === 2) {
      return Boolean(selectedDate) && !clinicInfo?.offDays.includes(getDayOfWeekKey(selectedDate));
    }
    if (step === 3) return Boolean(selectedTime);
    if (step === 4) {
      return (
        /^[6-9]\d{9}$/.test(phone) &&
        name.trim().length >= 2 &&
        consent
      );
    }
    return false;
  };

  const handleNext = async () => {
    setErrorMsg('');
    if (step < TOTAL_STEPS) {
      playGentleChime();
      if (step === 2) {
        setSelectedTime('');
      }
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createPublicBooking({
        patientName: name.trim(),
        phone,
        date: selectedDate,
        startTime: selectedTime,
        durationMinutes: DEFAULT_SESSION_MINUTES,
        problemArea: effectiveProblemArea,
        description: description.trim(),
        consent
      });
      setConfirmedAppt(created);
      setStep(5);
      if (voiceGuideEnabled) {
        playAnimeFanfare();
        setTimeout(() => {
          speakInstruction({
            text: tText(lang, 'step6Title'),
            lang,
            voiceKey: 'step6',
            isAuto: true
          });
        }, 550);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        if (err.status === 409) {
          setSelectedTime('');
          setStep(3);
          await fetchSlots();
        }
      } else {
        setErrorMsg('Unable to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetBooking = () => {
    setConfirmedAppt(null);
    setProblemArea('');
    setCustomOtherArea('');
    setSelectedTime('');
    setDescription('');
    setConsent(false);
    setErrorMsg('');
    setStep(1);
    setShowWelcome(true);
  };

  const handleStartFromWelcome = (preselectArea?: string) => {
    setShowWelcome(false);
    if (preselectArea) {
      setProblemArea(preselectArea);
      setStep(2);
    } else {
      setStep(1);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollDateStrip = (dir: number) => {
    dateStripRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const renderSlotButton = (slot: SlotItem) => {
    const isSelected = selectedTime === slot.startTime;
    if (!slot.available) {
      return (
        <button
          key={slot.startTime}
          type="button"
          disabled
          title={slot.reason}
          className="min-h-[50px] cursor-not-allowed rounded-2xl border border-slate-200/80 bg-slate-100/85 px-2 py-2 text-xs font-medium text-slate-400 line-through dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-600"
        >
          {formatTime12h(slot.startTime)}
        </button>
      );
    }
    return (
      <motion.button
        key={slot.startTime}
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          setSelectedTime(slot.startTime);
          setErrorMsg('');
        }}
        className={`min-h-[50px] rounded-2xl border px-2 py-2 text-xs font-bold transition sm:text-sm ${
          isSelected
            ? 'border-sandal-500 bg-gradient-to-r from-sandal-500 to-sandal-600 text-white shadow-md ring-2 ring-sandal-300'
            : 'border-emerald-300 bg-emerald-50/95 text-emerald-800 shadow-glow hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/70'
        }`}
      >
        {formatTime12h(slot.startTime)}
      </motion.button>
    );
  };

  const stepIcons = [
    { num: 1, icon: <Activity className="h-4 w-4" />, emoji: '🧍' },
    { num: 2, icon: <Calendar className="h-4 w-4" />, emoji: '📅' },
    { num: 3, icon: <Sun className="h-4 w-4" />, emoji: '🕒' },
    { num: 4, icon: <Phone className="h-4 w-4" />, emoji: '📞' }
  ];

  const stepGuides: Record<number, { pose: DoctorPose; voiceKey: VoiceClipKey; en: string; ta: string }> = {
    1: {
      pose: 'point',
      voiceKey: 'step1',
      en: 'Tap on the body picture where it hurts, then tap Continue!',
      ta: 'உடம்புல எங்கே வலிக்குதுன்னு படத்துல டச் பண்ணுங்க, அப்புறம் கண்டினியூ அழுத்துங்க!'
    },
    2: {
      pose: 'point',
      voiceKey: 'step2',
      en: 'Pick whichever day works best for you from the date cards below!',
      ta: 'உங்களுக்கு எந்த நாள் ஓகேன்னு கீழே இருக்கிற டேட் கார்டை டச் பண்ணுங்க!'
    },
    3: {
      pose: 'point',
      voiceKey: 'step4',
      en: 'Tap any glowing green time slot that fits your day!',
      ta: 'பச்சை கலர்ல தெரியுற டைம்ல உங்களுக்கு ஈஸியான டைமை டச் பண்ணுங்க!'
    },
    4: {
      pose: 'write',
      voiceKey: 'step5',
      en: 'Type your phone number & name, tick the box, and confirm!',
      ta: 'உங்க போன் நம்பர், பேரு டைப் பண்ணி, டிக் பண்ணி கன்ஃபார்ம் கொடுங்க!'
    }
  };

  const currentGuide = stepGuides[step] || stepGuides[1];

  const progressPercent = step <= TOTAL_STEPS ? (step / TOTAL_STEPS) * 100 : 100;

  return (
    <div className="relative min-h-screen flex flex-col">
      <CalmPhysioBackground />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-teal-100/80 bg-white/80 backdrop-blur-md dark:border-teal-900/50 dark:bg-surface-dark/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button type="button" onClick={resetBooking} className="text-left">
            <SukhamLogo />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLookupOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/90 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
            >
              <Calendar className="h-4 w-4 text-teal-600" />
              <span>{tText(lang, 'myBookings')}</span>
            </button>
            <TopControls />
          </div>
        </div>

        {/* Animated Progress Bar */}
        {!showWelcome && step <= TOTAL_STEPS && (
          <div className="h-1.5 w-full bg-teal-100/80 dark:bg-teal-950">
            <motion.div
              className="h-full bg-gradient-to-r from-teal-500 via-emerald-400 to-sandal-500"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        )}
      </header>

      {/* Main Content */}
      {showWelcome ? (
        <main className="flex-1">
          <WelcomeHero
            lang={lang}
            clinicInfo={clinicInfo}
            onStartBooking={handleStartFromWelcome}
            onOpenMyBookings={() => setLookupOpen(true)}
          />
        </main>
      ) : (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 lg:py-8 lg:pb-12">
        {/* Walking/Pointing Anime Doctor Guide on every slide (Steps 1–5) */}
        {step <= TOTAL_STEPS && (
          <div className="mb-5">
            <AnimeDoctor
              pose={currentGuide.pose}
              lang={lang}
              messageEn={currentGuide.en}
              messageTa={currentGuide.ta}
              speechEn={currentGuide.en}
              speechTa={currentGuide.ta}
              voiceKey={currentGuide.voiceKey}
              autoSpeak
              compact
              walkIn
            />
          </div>
        )}

        {/* Visual Step Icon Indicator */}
        {step <= TOTAL_STEPS && (
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {stepIcons.map((item) => {
                const done = step > item.num;
                const current = step === item.num;
                return (
                  <button
                    key={item.num}
                    type="button"
                    disabled={item.num > step}
                    onClick={() => item.num < step && setStep(item.num)}
                    className={`flex h-10 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-bold transition sm:px-3.5 ${
                      current
                        ? 'border-sandal-500 bg-sandal-500 text-white shadow-sm'
                        : done
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-teal-100 bg-white/70 text-slate-400 dark:border-teal-900 dark:bg-surface-darkCard/60'
                    }`}
                  >
                    <span>{done ? '✓' : item.emoji}</span>
                    <span className="hidden sm:inline">{item.num}</span>
                  </button>
                );
              })}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              {tText(lang, 'stepOf', { step, total: TOTAL_STEPS })}
            </div>
          </div>
        )}

        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}

        {step === 5 && confirmedAppt ? (
          /* STEP 6: ANIME-STYLE CELEBRATION CONFIRMATION */
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="relative mx-auto max-w-xl overflow-hidden glass-card rounded-3xl p-6 text-center sm:p-10"
          >
            <AnimeCelebration />

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <div className="mt-2 flex items-center justify-center gap-3">
                <SukhamLogo compact />
                <SpeakButton
                  text={tText(lang, 'step6Title')}
                  lang={lang}
                  voiceKey="step6"
                />
              </div>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {tText(lang, 'step6Title')}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {tText(lang, 'step6Subtitle')}
              </p>

              {/* Visual Ticket Summary */}
              <div className="mt-6 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/70 via-white to-sandal-50/50 p-5 text-left dark:border-teal-900/60 dark:from-surface-dark dark:to-surface-darkCard space-y-3">
                <div className="flex items-center justify-between border-b border-teal-100 pb-2.5 dark:border-teal-900/50">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    🎫 {tText(lang, 'bookingRef')}
                  </span>
                  <span className="rounded-lg bg-teal-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                    #SPC-{String(confirmedAppt.id).padStart(4, '0')}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <span className="text-lg">👤</span>
                    <div>
                      <div className="text-xs text-slate-500">{tText(lang, 'nameLabel')}</div>
                      <div className="font-bold text-slate-900 dark:text-white">{confirmedAppt.patientName}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-lg">🩹</span>
                    <div>
                      <div className="text-xs text-slate-500">{tText(lang, 'selectedAreaLabel')}</div>
                      <div className="font-bold text-teal-700 dark:text-teal-300">
                        {translateBodyArea(lang, confirmedAppt.problemArea)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-lg">📅</span>
                    <div>
                      <div className="text-xs text-slate-500">{tText(lang, 'step2Title')}</div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {formatDateDisplay(confirmedAppt.date, lang)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-lg">⏰</span>
                    <div>
                      <div className="text-xs text-slate-500">{tText(lang, 'step4Title')}</div>
                      <div className="font-bold text-sandal-600 dark:text-sandal-400">
                        {formatTime12h(confirmedAppt.startTime)} – {formatTime12h(confirmedAppt.endTime)} ({confirmedAppt.durationMinutes}m)
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={buildGoogleCalendarUrl({
                    title: `SUKHAM Physio Care — ${confirmedAppt.problemArea}`,
                    date: confirmedAppt.date,
                    startTime: confirmedAppt.startTime,
                    endTime: confirmedAppt.endTime,
                    details: `Appointment Ref: #SPC-${confirmedAppt.id}\nProblem: ${confirmedAppt.problemArea}\n${confirmedAppt.description}`,
                    location: clinicInfo?.address || 'SUKHAM Physio Care'
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-4 font-semibold text-teal-800 transition hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-dark dark:text-teal-200"
                >
                  <CalendarPlus className="h-4 w-4 text-teal-600" />
                  <span>{tText(lang, 'addToGoogleCal')}</span>
                </a>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `SUKHAM Physio Care Appointment Confirmed\nRef: #SPC-${confirmedAppt.id}\nName: ${confirmedAppt.patientName}\nDate: ${formatDateDisplay(confirmedAppt.date, 'en')}\nTime: ${formatTime12h(confirmedAppt.startTime)} (${confirmedAppt.durationMinutes} min)\nArea: ${confirmedAppt.problemArea}\nLocation: ${clinicInfo?.mapsLink || ''}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 font-semibold text-white transition hover:bg-emerald-700"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{tText(lang, 'shareWhatsApp')}</span>
                </a>
              </div>

              <button
                type="button"
                onClick={resetBooking}
                className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-sandal-500 px-6 font-semibold text-white transition hover:bg-sandal-600"
              >
                {tText(lang, 'bookAnother')}
              </button>
            </motion.div>
          </motion.div>
        ) : (
          /* STEPS 1–5 */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="glass-card rounded-3xl p-5 sm:p-8">
                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                            {tText(lang, 'step1Title')}
                          </h1>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {tText(lang, 'step1Subtitle')}
                          </p>
                        </div>
                      </div>

                      <BodyMapSvg
                        selectedArea={problemArea}
                        onSelect={(area) => {
                          setProblemArea(area);
                          setErrorMsg('');
                        }}
                        lang={lang}
                      />

                      {problemArea === 'Other' && (
                        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                          <input
                            type="text"
                            maxLength={80}
                            value={customOtherArea}
                            onChange={(e) => setCustomOtherArea(e.target.value)}
                            placeholder={tText(lang, 'otherProblemPlaceholder')}
                            className="min-h-[48px] w-full rounded-xl border border-sandal-300 bg-white px-4 text-base outline-none focus:border-sandal-500 dark:border-sandal-700 dark:bg-surface-dark dark:text-white"
                          />
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                            {tText(lang, 'step2Title')}
                          </h1>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {tText(lang, 'step2Subtitle')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollDateStrip(-1)}
                            aria-label="Scroll dates left"
                            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollDateStrip(1)}
                            aria-label="Scroll dates right"
                            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div
                        ref={dateStripRef}
                        className="flex snap-x gap-2.5 overflow-x-auto pb-2 no-scrollbar"
                      >
                        {upcomingDates.map((d, idx) => {
                          const dayKey = getDayOfWeekKey(d);
                          const isOff = clinicInfo?.offDays.includes(dayKey) ?? false;
                          const parts = formatDateParts(d, lang);
                          const active = selectedDate === d;
                          return (
                            <motion.button
                              key={d}
                              type="button"
                              whileTap={isOff ? undefined : { scale: 0.95 }}
                              disabled={isOff}
                              onClick={() => {
                                setSelectedDate(d);
                                setSelectedTime('');
                              }}
                              className={`snap-start relative flex min-h-[100px] min-w-[82px] shrink-0 flex-col items-center justify-center rounded-2xl border px-3 py-2.5 transition ${
                                isOff
                                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-600'
                                  : active
                                  ? 'border-sandal-500 bg-gradient-to-b from-teal-600 to-teal-700 text-white shadow-md ring-2 ring-teal-200'
                                  : 'border-teal-100 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50/50 dark:border-teal-900 dark:bg-surface-dark dark:text-slate-200'
                              }`}
                            >
                              {idx === 0 && !isOff && (
                                <span className="mb-1 rounded-full bg-sandal-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                                  {lang === 'ta' ? 'இன்று' : 'Today'}
                                </span>
                              )}
                              <span className="text-[11px] font-semibold uppercase opacity-80">
                                {parts.weekday}
                              </span>
                              <span className="my-0.5 text-2xl font-extrabold">{parts.day}</span>
                              <span className="text-[11px] font-medium">
                                {isOff ? `🚫 ${tText(lang, 'closedLabel')}` : parts.month}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div
                      key="step3-slots"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                            {tText(lang, 'step4Title')}
                          </h1>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {tText(lang, 'step4Subtitle')}
                          </p>
                        </div>
                      </div>

                      {/* Visual Legend */}
                      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 shadow-glow" />
                          {tText(lang, 'availableLegend')}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3.5 w-3.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                          {tText(lang, 'bookedLegend')}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3.5 w-3.5 rounded-full bg-sandal-500" />
                          {tText(lang, 'selectedLegend')}
                        </span>
                      </div>

                      {slotsLoading ? (
                        <div className="space-y-4">
                          {slotsSlowNotice && (
                            <div className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                              {tText(lang, 'slotsWakingNotice')}
                            </div>
                          )}
                          <div className="h-5 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                            {Array.from({ length: 8 }).map((_, i) => (
                              <div key={i} className="h-12 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                            ))}
                          </div>
                        </div>
                      ) : slotsError ? (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                            <div className="flex-1">
                              <p className="font-semibold">{slotsError}</p>
                              <button
                                type="button"
                                onClick={() => fetchSlots(true)}
                                className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-bold text-white hover:bg-teal-700"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>{tText(lang, 'retryBtn')}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : slotsData?.offDay ? (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                          {tText(lang, 'offDayNotice')}
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {slotsData && slotsData.morningSlots.length > 0 && (
                            <div className="rounded-2xl border border-amber-100/80 bg-amber-50/30 p-3.5 dark:border-amber-900/30 dark:bg-amber-950/10">
                              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-teal-800 dark:text-teal-200">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/50">
                                  <Sun className="h-4 w-4" />
                                </span>
                                <span>☀️ {tText(lang, 'morningSession')}</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                                {slotsData.morningSlots.map(renderSlotButton)}
                              </div>
                            </div>
                          )}

                          {slotsData && slotsData.eveningSlots.length > 0 && (
                            <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/30 p-3.5 dark:border-indigo-900/30 dark:bg-indigo-950/10">
                              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-teal-800 dark:text-teal-200">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300">
                                  <Moon className="h-4 w-4" />
                                </span>
                                <span>🌙 {tText(lang, 'eveningSession')}</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                                {slotsData.eveningSlots.map(renderSlotButton)}
                              </div>
                            </div>
                          )}

                          {slotsData &&
                            slotsData.morningSlots.every((s) => !s.available) &&
                            slotsData.eveningSlots.every((s) => !s.available) && (
                              <div className="rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                                {tText(lang, 'noSlotsDay')}
                              </div>
                            )}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {step === 4 && (
                    <motion.div
                      key="step4-details"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                            {tText(lang, 'step5Title')}
                          </h1>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {tText(lang, 'step5Subtitle')}
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                          <span>📱</span>
                          <span>{tText(lang, 'phoneLabel')}</span>
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={14}
                            value={phone}
                            onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
                            placeholder={tText(lang, 'phonePlaceholder')}
                            className="min-h-[50px] w-full rounded-xl border border-teal-200 bg-white pl-11 pr-4 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                          />
                        </div>
                        {autoFilledName && (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <UserCheck className="h-3.5 w-3.5" />
                            {tText(lang, 'welcomeBackChip')}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                          <span>👤</span>
                          <span>{tText(lang, 'nameLabel')}</span>
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
                          <input
                            type="text"
                            maxLength={100}
                            value={name}
                            onChange={(e) => {
                              setName(e.target.value);
                              setAutoFilledName(false);
                            }}
                            placeholder={tText(lang, 'namePlaceholder')}
                            className="min-h-[50px] w-full rounded-xl border border-teal-200 bg-white pl-11 pr-4 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            <MessageSquareHeart className="h-4 w-4 text-sandal-500" />
                            <span>{tText(lang, 'descriptionLabel')}</span>
                          </label>
                          <span className="text-xs text-slate-400">{description.length}/1000</span>
                        </div>
                        <textarea
                          rows={3}
                          maxLength={1000}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder={tText(lang, 'descriptionPlaceholder')}
                          className="w-full rounded-xl border border-teal-200 bg-white p-3.5 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                        />
                      </div>

                      <label className="flex min-h-[54px] cursor-pointer items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 transition hover:bg-teal-100/60 dark:border-teal-900 dark:bg-teal-950/30">
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                          className="h-6 w-6 shrink-0 rounded border-teal-400 text-teal-600 focus:ring-teal-500"
                        />
                        <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          {tText(lang, 'consentText')}
                        </span>
                      </label>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Desktop navigation buttons */}
                <div className="mt-7 hidden items-center justify-between gap-3 border-t border-teal-100/80 pt-5 dark:border-teal-900/50 md:flex">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal-200 px-5 font-semibold text-teal-800 transition hover:bg-teal-50 dark:border-teal-800 dark:text-teal-200"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      {tText(lang, 'backBtn')}
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="button"
                    disabled={!canProceed() || submitting}
                    onClick={handleNext}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-sandal-500 px-7 font-bold text-white shadow-sm transition hover:bg-sandal-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      {submitting
                        ? tText(lang, 'bookingInProgress')
                        : step === TOTAL_STEPS
                        ? tText(lang, 'confirmBookingBtn')
                        : tText(lang, 'continueBtn')}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Panel (Desktop Summary + Clinic Info) */}
            <aside className="hidden lg:block lg:col-span-5 space-y-5 sticky top-24">
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {tText(lang, 'summaryTitle')}
                  </h2>
                  <FileText className="h-5 w-5 text-teal-600" />
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-surface-light p-3 dark:bg-surface-dark">
                    <span className="text-slate-500">🩹 {tText(lang, 'selectedAreaLabel')}</span>
                    <span className="font-bold text-teal-700 dark:text-teal-300">
                      {problemArea ? translateBodyArea(lang, effectiveProblemArea) : tText(lang, 'notSelectedYet')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-surface-light p-3 dark:bg-surface-dark">
                    <span className="text-slate-500">📅 {tText(lang, 'step2Title')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {formatDateDisplay(selectedDate, lang)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-surface-light p-3 dark:bg-surface-dark">
                    <span className="text-slate-500">⏰ {tText(lang, 'step4Title')}</span>
                    <span className="font-bold text-sandal-600 dark:text-sandal-400">
                      {selectedTime ? formatTime12h(selectedTime) : tText(lang, 'notSelectedYet')}
                    </span>
                  </div>
                </div>

                {clinicInfo && (
                  <div className="border-t border-teal-100 pt-4 text-xs text-slate-600 dark:border-teal-900/50 dark:text-slate-300 space-y-1.5">
                    <div className="font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      {tText(lang, 'clinicHoursTitle')}
                    </div>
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
                        <div>
                          ☀️ {tText(lang, 'sundayMorningLabel')}:{' '}
                          {formatTime12h(clinicInfo.sundayMorningStart)} –{' '}
                          {formatTime12h(clinicInfo.sundayMorningEnd)}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
      )}

      {/* Mobile Sticky Bottom Bar */}
      {!showWelcome && step <= TOTAL_STEPS && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-teal-100 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-teal-900/60 dark:bg-surface-darkCard/95 md:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-teal-200 px-4 font-semibold text-teal-800 dark:border-teal-800 dark:text-teal-200"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              disabled={!canProceed() || submitting}
              onClick={handleNext}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-sandal-500 px-5 font-bold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {submitting
                  ? tText(lang, 'bookingInProgress')
                  : step === TOTAL_STEPS
                  ? tText(lang, 'confirmBookingBtn')
                  : tText(lang, 'continueBtn')}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <MyBookingsModal
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        onSlotsChanged={fetchSlots}
      />

      <Footer />
    </div>
  );
};
