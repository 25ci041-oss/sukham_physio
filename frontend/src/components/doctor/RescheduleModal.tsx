import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText } from '../../i18n/translations';
import { DaySlotsResponse, DoctorAppointment } from '../../types';
import { api, ApiError } from '../../utils/api';
import { formatTime12h, getTodayIst } from '../../utils/istDate';

interface RescheduleModalProps {
  appointment: DoctorAppointment | null;
  onClose: () => void;
  onRescheduled: (updated: DoctorAppointment) => void;
}

export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  appointment,
  onClose,
  onRescheduled
}) => {
  const { lang } = useApp();
  const [date, setDate] = useState(getTodayIst());
  const [duration, setDuration] = useState(45);
  const [startTime, setStartTime] = useState('');
  const [slotsData, setSlotsData] = useState<DaySlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!appointment) return;
    setDate(appointment.date >= getTodayIst() ? appointment.date : getTodayIst());
    setDuration(appointment.durationMinutes);
    setStartTime('');
    setError('');
  }, [appointment]);

  useEffect(() => {
    if (!appointment) return;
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
  }, [appointment, date, duration]);

  const handleSave = async () => {
    if (!appointment || !startTime) return;
    setSaving(true);
    setError('');
    try {
      const updated = await api.rescheduleDoctorAppointment(appointment.id, {
        date,
        startTime,
        durationMinutes: duration
      });
      onRescheduled(updated);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reschedule.');
      api.getSlots(date, duration).then(setSlotsData).catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  const available = slotsData
    ? [...slotsData.morningSlots, ...slotsData.eveningSlots].filter((s) => s.available)
    : [];

  return (
    <AnimatePresence>
      {appointment && (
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
            className="w-full rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-surface-darkCard sm:max-w-md sm:rounded-3xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {tText(lang, 'rescheduleTitle')}
                </h3>
                <p className="text-xs text-slate-500">{appointment.patientName}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                min={getTodayIst()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              >
                <option value={30}>30 {tText(lang, 'minLabel')}</option>
                <option value={45}>45 {tText(lang, 'minLabel')}</option>
                <option value={60}>60 {tText(lang, 'minLabel')}</option>
              </select>
            </div>

            {loadingSlots ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            ) : available.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                {tText(lang, 'noSlotsDay')}
              </div>
            ) : (
              <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto">
                {available.map((s) => (
                  <button
                    key={s.startTime}
                    type="button"
                    onClick={() => setStartTime(s.startTime)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                      startTime === s.startTime
                        ? 'border-sandal-500 bg-sandal-500 text-white'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    }`}
                  >
                    {formatTime12h(s.startTime)}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={!startTime || saving}
              onClick={handleSave}
              className="min-h-[48px] w-full rounded-xl bg-sandal-500 font-bold text-white hover:bg-sandal-600 disabled:opacity-50"
            >
              {tText(lang, 'saveRescheduleBtn')}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
