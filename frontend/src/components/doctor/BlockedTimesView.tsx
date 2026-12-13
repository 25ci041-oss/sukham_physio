import React, { useEffect, useState } from 'react';
import { AlertCircle, CalendarOff, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText } from '../../i18n/translations';
import { BlockedTime } from '../../types';
import { api, ApiError } from '../../utils/api';
import { addDays, formatDateDisplay, formatTime12h, getTodayIst } from '../../utils/istDate';

interface BlockedTimesViewProps {
  onChanged?: () => void;
}

export const BlockedTimesView: React.FC<BlockedTimesViewProps> = ({ onChanged }) => {
  const { lang } = useApp();
  const [startDate, setStartDate] = useState(getTodayIst());
  const [endDate, setEndDate] = useState('');
  const [fromTime, setFromTime] = useState('10:30');
  const [toTime, setToTime] = useState('14:00');
  const [reason, setReason] = useState('');
  const [blocks, setBlocks] = useState<BlockedTime[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadBlocks = () => {
    setLoading(true);
    const today = getTodayIst();
    api
      .getBlockedTimes(today, addDays(today, 60))
      .then(setBlocks)
      .catch(() => setBlocks([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.createBlockedTimes({
        startDate,
        endDate: endDate || undefined,
        fromTime,
        toTime,
        reason: reason.trim()
      });
      setReason('');
      setEndDate('');
      loadBlocks();
      onChanged?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create blocked time.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteBlockedTime(id);
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      onChanged?.();
    } catch {
      // ignore
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="glass-card rounded-3xl p-5 lg:col-span-5 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {tText(lang, 'blockTimeTitle')}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {tText(lang, 'blockTimeSubtitle')}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'startDateLabel')}
              </label>
              <input
                type="date"
                required
                min={getTodayIst()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'endDateLabel')}
              </label>
              <input
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'fromTimeLabel')}
              </label>
              <input
                type="time"
                required
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'toTimeLabel')}
              </label>
              <input
                type="time"
                required
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {tText(lang, 'reasonLabel')}
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={tText(lang, 'reasonPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] w-full rounded-xl bg-sandal-500 font-bold text-white hover:bg-sandal-600 disabled:opacity-50"
          >
            {tText(lang, 'addBlockBtn')}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-3">
        {loading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ) : blocks.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-8 text-center text-sm text-slate-500">
            <CalendarOff className="mb-2 h-8 w-8 text-teal-500 opacity-70" />
            <span>No upcoming blocked intervals.</span>
          </div>
        ) : (
          blocks.map((b) => (
            <div
              key={b.id}
              className="glass-card flex items-center justify-between gap-3 rounded-2xl p-4"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatDateDisplay(b.date, lang)} · {formatTime12h(b.fromTime)} – {formatTime12h(b.toTime)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{b.reason}</div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                aria-label="Delete block"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
