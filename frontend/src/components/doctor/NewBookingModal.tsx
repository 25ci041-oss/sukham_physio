import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BODY_AREAS, tText } from '../../i18n/translations';
import { BookingSource, DaySlotsResponse, DoctorAppointment } from '../../types';
import { api, ApiError } from '../../utils/api';
import { formatTime12h, getTodayIst, normalizePhoneInput } from '../../utils/istDate';

interface NewBookingModalProps {
  open: boolean;
  defaultDate: string;
  onClose: () => void;
  onCreated: (appt: DoctorAppointment) => void;
}

export const NewBookingModal: React.FC<NewBookingModalProps> = ({
  open,
  defaultDate,
  onClose,
  onCreated
}) => {
  const { lang } = useApp();
  const [phone, setPhone] = useState('');
  const [patientName, setPatientName] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [duration, setDuration] = useState(45);
  const [startTime, setStartTime] = useState('');
  const [problemArea, setProblemArea] = useState('Lower Back');
  const [description, setDescription] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [source, setSource] = useState<BookingSource>('PHONE');

  const [slotsData, setSlotsData] = useState<DaySlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDate(defaultDate >= getTodayIst() ? defaultDate : getTodayIst());
      setStartTime('');
      setError('');
    }
  }, [open, defaultDate]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingSlots(true);
    setStartTime('');
    api
      .getSlots(date, duration)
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
  }, [open, date, duration]);

  // Auto-fill existing patient name
  useEffect(() => {
    if (!/^[6-9]\d{9}$/.test(phone)) return;
    api
      .lookupByPhone(phone)
      .then((res) => {
        if (res.foundPatient && res.patientName && !patientName.trim()) {
          setPatientName(res.patientName);
        }
      })
      .catch(() => {});
  }, [phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await api.createDoctorAppointment({
        patientName: patientName.trim(),
        phone,
        date,
        startTime,
        durationMinutes: duration,
        problemArea,
        description: description.trim(),
        source,
        doctorNotes: doctorNotes.trim() || undefined
      });
      setPhone('');
      setPatientName('');
      setDescription('');
      setDoctorNotes('');
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save appointment.');
      api.getSlots(date, duration).then(setSlotsData).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const availableSlots = slotsData
    ? [...slotsData.morningSlots, ...slotsData.eveningSlots].filter((s) => s.available)
    : [];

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
            className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-surface-darkCard sm:max-w-lg sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-teal-100 px-5 py-4 dark:border-teal-900/60">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {tText(lang, 'newPhoneBookingTitle')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {tText(lang, 'phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(normalizePhoneInput(e.target.value))}
                    placeholder="9876543210"
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {tText(lang, 'nameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {tText(lang, 'step2Title')}
                  </label>
                  <input
                    type="date"
                    required
                    min={getTodayIst()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {tText(lang, 'step3Title')}
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  >
                    <option value={30}>30 {tText(lang, 'minLabel')}</option>
                    <option value={45}>45 {tText(lang, 'minLabel')}</option>
                    <option value={60}>60 {tText(lang, 'minLabel')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {tText(lang, 'step4Title')}
                </label>
                {loadingSlots ? (
                  <div className="h-12 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                ) : availableSlots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700">
                    {tText(lang, 'noSlotsDay')}
                  </div>
                ) : (
                  <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => setStartTime(slot.startTime)}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                          startTime === slot.startTime
                            ? 'border-sandal-500 bg-sandal-500 text-white'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                        }`}
                      >
                        {formatTime12h(slot.startTime)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {tText(lang, 'selectedAreaLabel')}
                  </label>
                  <select
                    value={problemArea}
                    onChange={(e) => setProblemArea(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  >
                    {BODY_AREAS.map((b) => (
                      <option key={b.key} value={b.key}>
                        {lang === 'ta' ? b.ta : b.en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as BookingSource)}
                    className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                  >
                    <option value="PHONE">{tText(lang, 'sourcePHONE')}</option>
                    <option value="ONLINE">{tText(lang, 'sourceONLINE')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {tText(lang, 'descriptionLabel')}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-teal-200 bg-surface-light p-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {tText(lang, 'privateNotesLabel')}
                </label>
                <textarea
                  rows={2}
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  className="w-full rounded-xl border border-teal-200 bg-surface-light p-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !startTime || !/^[6-9]\d{9}$/.test(phone)}
                className="min-h-[48px] w-full rounded-xl bg-sandal-500 font-bold text-white hover:bg-sandal-600 disabled:opacity-50"
              >
                {submitting ? tText(lang, 'bookingInProgress') : tText(lang, 'confirmBookingBtn')}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
