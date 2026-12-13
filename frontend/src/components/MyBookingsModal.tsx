import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, RefreshCw, Search, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tText, translateBodyArea } from '../i18n/translations';
import { DaySlotsResponse, PublicAppointment } from '../types';
import { api, ApiError } from '../utils/api';
import {
  addDays,
  formatDateDisplay,
  formatDateParts,
  formatTime12h,
  getDayOfWeekKey,
  getTodayIst,
  normalizePhoneInput
} from '../utils/istDate';

interface MyBookingsModalProps {
  open: boolean;
  onClose: () => void;
  onSlotsChanged?: () => void;
}

export const MyBookingsModal: React.FC<MyBookingsModalProps> = ({ open, onClose, onSlotsChanged }) => {
  const { lang, clinicInfo } = useApp();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [appointments, setAppointments] = useState<PublicAppointment[]>([]);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState('');

  // Reschedule state
  const [rescheduleTarget, setRescheduleTarget] = useState<PublicAppointment | null>(null);
  const [newDate, setNewDate] = useState(getTodayIst());
  const [newDuration, setNewDuration] = useState(30);
  const [newTime, setNewTime] = useState('');
  const [slotsData, setSlotsData] = useState<DaySlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const upcomingDates = Array.from({ length: 21 }, (_, i) => addDays(getTodayIst(), i));

  useEffect(() => {
    if (!rescheduleTarget) return;
    let active = true;
    setLoadingSlots(true);
    setNewTime('');
    api
      .getSlots(newDate, newDuration)
      .then((res) => {
        if (active) setSlotsData(res);
      })
      .catch(() => {
        if (active) setSlotsData(null);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [rescheduleTarget, newDate, newDuration]);

  const handleLookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = normalizePhoneInput(phone);
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setToast('');
    setLoading(true);
    try {
      const res = await api.lookupByPhone(cleaned);
      setSearched(true);
      setPatientName(res.patientName);
      setAppointments(res.appointments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to fetch bookings.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (appt: PublicAppointment) => {
    if (!window.confirm(tText(lang, 'confirmCancelPrompt'))) return;
    setActionBusyId(appt.id);
    setError('');
    try {
      const updated = await api.cancelPublicBooking(appt.id, normalizePhoneInput(phone));
      setAppointments((prev) => prev.map((a) => (a.id === appt.id ? updated : a)));
      setToast(lang === 'ta' ? 'முன்பதிவு ரத்து செய்யப்பட்டது.' : 'Appointment cancelled. Slot freed.');
      onSlotsChanged?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel appointment.');
    } finally {
      setActionBusyId(null);
    }
  };

  const openReschedule = (appt: PublicAppointment) => {
    setRescheduleTarget(appt);
    setNewDate(appt.date >= getTodayIst() ? appt.date : getTodayIst());
    setNewDuration(appt.durationMinutes || 30);
    setNewTime('');
    setError('');
  };

  const confirmReschedule = async () => {
    if (!rescheduleTarget || !newTime) return;
    setActionBusyId(rescheduleTarget.id);
    setError('');
    try {
      const updated = await api.reschedulePublicBooking(rescheduleTarget.id, {
        phone: normalizePhoneInput(phone),
        date: newDate,
        startTime: newTime,
        durationMinutes: newDuration
      });
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setRescheduleTarget(null);
      setToast(lang === 'ta' ? 'நேரம் மாற்றப்பட்டது!' : 'Appointment rescheduled successfully.');
      onSlotsChanged?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reschedule.');
      // Refresh slots on conflict
      api.getSlots(newDate, newDuration).then(setSlotsData).catch(() => {});
    } finally {
      setActionBusyId(null);
    }
  };

  const allSlots = slotsData ? [...slotsData.morningSlots, ...slotsData.eveningSlots] : [];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-surface-darkCard sm:max-w-xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-teal-100 px-5 py-4 dark:border-teal-900/60">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {rescheduleTarget ? tText(lang, 'rescheduleTitle') : tText(lang, 'lookupTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tText(lang, 'lookupSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRescheduleTarget(null);
                  onClose();
                }}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {toast && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{toast}</span>
                </div>
              )}

              {!rescheduleTarget ? (
                <>
                  <form onSubmit={handleLookup} className="flex gap-2">
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone}
                      onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
                      placeholder={tText(lang, 'phonePlaceholder')}
                      className="min-h-[48px] flex-1 rounded-xl border border-teal-200 bg-surface-light px-4 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-600 px-5 font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                    >
                      <Search className="h-4 w-4" />
                      <span>{tText(lang, 'lookupBtn')}</span>
                    </button>
                  </form>

                  {searched && patientName && (
                    <div className="text-sm font-semibold text-teal-700 dark:text-teal-300">
                      {patientName}
                    </div>
                  )}

                  {searched && appointments.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      {tText(lang, 'noBookingsFound')}
                    </div>
                  )}

                  <div className="space-y-3">
                    {appointments.map((appt) => {
                      const canModify = appt.status === 'BOOKED' && appt.date >= getTodayIst();
                      return (
                        <div
                          key={appt.id}
                          className="rounded-2xl border border-teal-100 bg-surface-light/70 p-4 dark:border-teal-900/60 dark:bg-surface-dark/60"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                              <Calendar className="h-4 w-4 text-teal-600" />
                              <span>{formatDateDisplay(appt.date, lang)}</span>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                appt.status === 'BOOKED'
                                  ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200'
                                  : appt.status === 'DONE'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {tText(lang, `status${appt.status}`)}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <Clock className="h-4 w-4 text-sandal-500" />
                              {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)} ({appt.durationMinutes}m)
                            </span>
                            <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-surface-darkCard dark:text-teal-300">
                              {translateBodyArea(lang, appt.problemArea)}
                            </span>
                          </div>

                          {canModify && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={actionBusyId === appt.id}
                                onClick={() => openReschedule(appt)}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-300"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                {tText(lang, 'rescheduleBtn')}
                              </button>
                              <button
                                type="button"
                                disabled={actionBusyId === appt.id}
                                onClick={() => handleCancel(appt)}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                              >
                                {tText(lang, 'cancelBtn')}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {upcomingDates.map((d) => {
                      const isOff = clinicInfo?.offDays.includes(getDayOfWeekKey(d));
                      const parts = formatDateParts(d, lang);
                      const active = newDate === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          disabled={isOff}
                          onClick={() => setNewDate(d)}
                          className={`flex min-h-[64px] min-w-[66px] shrink-0 flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs transition ${
                            isOff
                              ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                              : active
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-teal-100 bg-white text-slate-700 hover:border-teal-300 dark:border-teal-900 dark:bg-surface-dark dark:text-slate-200'
                          }`}
                        >
                          <span className="text-[10px] uppercase">{parts.weekday}</span>
                          <span className="text-base font-bold">{parts.day}</span>
                          <span className="text-[10px]">{parts.month}</span>
                        </button>
                      );
                    })}
                  </div>

                  {loadingSlots ? (
                    <div className="grid grid-cols-3 gap-2">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="h-11 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {allSlots
                        .filter((s) => s.available)
                        .map((s) => (
                          <button
                            key={s.startTime}
                            type="button"
                            onClick={() => setNewTime(s.startTime)}
                            className={`min-h-[46px] rounded-xl border text-xs font-semibold transition ${
                              newTime === s.startTime
                                ? 'border-sandal-500 bg-sandal-500 text-white'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                            }`}
                          >
                            {formatTime12h(s.startTime)}
                          </button>
                        ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(null)}
                      className="min-h-[48px] flex-1 rounded-xl border border-slate-200 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      {tText(lang, 'backBtn')}
                    </button>
                    <button
                      type="button"
                      disabled={!newTime || actionBusyId !== null}
                      onClick={confirmReschedule}
                      className="min-h-[48px] flex-1 rounded-xl bg-sandal-500 font-semibold text-white hover:bg-sandal-600 disabled:opacity-50"
                    >
                      {tText(lang, 'saveRescheduleBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
