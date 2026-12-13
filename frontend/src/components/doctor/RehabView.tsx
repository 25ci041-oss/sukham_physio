import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  CheckCircle2,
  HeartPulse,
  Phone,
  Search
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText } from '../../i18n/translations';
import { PatientSummary } from '../../types';
import { api, ApiError } from '../../utils/api';
import { formatDateDisplay } from '../../utils/istDate';

export const RehabView: React.FC = () => {
  const { lang } = useApp();
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'IN_REHAB' | 'COMPLETED'>('IN_REHAB');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const loadPatients = () => {
    setLoading(true);
    api
      .searchPatients('')
      .then(setPatients)
      .catch(() => setPatients([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const handleMarkCompleted = async (p: PatientSummary) => {
    setBusyId(p.id);
    setError('');
    setToast('');
    try {
      const updated = await api.updatePatientRehab(p.id, {
        treatmentStatus: 'COMPLETED',
        rehabStartDate: p.rehabStartDate,
        rehabPlan: p.rehabPlan || p.latestCause || undefined
      });
      setPatients((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setToast(`${p.name} — ${tText(lang, 'rehabCompleted')}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update rehab status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStartDateUpdate = async (p: PatientSummary, newStartDate: string) => {
    if (!newStartDate) return;
    setBusyId(p.id);
    setError('');
    try {
      const updated = await api.updatePatientRehab(p.id, {
        treatmentStatus: p.treatmentStatus,
        rehabStartDate: newStartDate,
        rehabPlan: p.rehabPlan || p.latestCause || undefined
      });
      setPatients((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setToast(tText(lang, 'rehabSavedMsg'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update start date.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToRehab = async (p: PatientSummary) => {
    setBusyId(p.id);
    setError('');
    setToast('');
    try {
      const updated = await api.updatePatientRehab(p.id, {
        treatmentStatus: 'IN_REHAB',
        rehabStartDate: p.rehabStartDate,
        rehabPlan: p.rehabPlan || p.latestCause || undefined
      });
      setPatients((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setToast(`${p.name} — ${tText(lang, 'rehabInRehab')}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to move to rehab.');
    } finally {
      setBusyId(null);
    }
  };

  const inRehabList = useMemo(
    () => patients.filter((p) => p.treatmentStatus === 'IN_REHAB'),
    [patients]
  );
  const completedList = useMemo(
    () => patients.filter((p) => p.treatmentStatus === 'COMPLETED'),
    [patients]
  );

  const visibleList = useMemo(() => {
    const base = subTab === 'IN_REHAB' ? inRehabList : completedList;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        (p.rehabPlan || '').toLowerCase().includes(q) ||
        (p.latestCause || '').toLowerCase().includes(q)
    );
  }, [subTab, inRehabList, completedList, query]);

  return (
    <div className="space-y-5">
      {/* Header & Sub-tabs */}
      <div className="glass-card flex flex-col gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-900/60 dark:text-teal-200">
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {tText(lang, 'rehabSectionTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tText(lang, 'rehabSectionSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('IN_REHAB')}
            className={`min-h-[44px] rounded-xl border px-4 text-xs font-bold transition ${
              subTab === 'IN_REHAB'
                ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                : 'border-teal-200 bg-white text-slate-700 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-dark dark:text-slate-200'
            }`}
          >
            {tText(lang, 'rehabInRehab')} ({inRehabList.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('COMPLETED')}
            className={`min-h-[44px] rounded-xl border px-4 text-xs font-bold transition ${
              subTab === 'COMPLETED'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                : 'border-teal-200 bg-white text-slate-700 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-dark dark:text-slate-200'
            }`}
          >
            {tText(lang, 'rehabCompleted')} ({completedList.length})
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tText(lang, 'searchPatientsPlaceholder')}
          className="min-h-[48px] w-full rounded-2xl border border-teal-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-darkCard dark:text-white"
        />
      </div>

      {/* Patient Cards */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : visibleList.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center text-sm text-slate-500">
          {tText(lang, 'rehabEmpty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleList.map((p) => {
            const isCompleted = p.treatmentStatus === 'COMPLETED';
            const causeText = p.rehabPlan || p.latestCause || 'Physiotherapy Care';
            return (
              <div key={p.id} className="glass-card rounded-3xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {p.name}
                    </h3>
                    <a
                      href={`tel:${p.phone}`}
                      className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {p.phone}
                    </a>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                        : 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200'
                    }`}
                  >
                    {isCompleted ? <Award className="h-3.5 w-3.5" /> : <Activity className="h-3.5 w-3.5" />}
                    {isCompleted
                      ? tText(lang, 'rehabCompletedDays', { days: p.rehabDays })
                      : tText(lang, 'rehabDayCount', { days: p.rehabDays })}
                  </span>
                </div>

                {/* Essential Rehab Details: Cause + Start Date + Visits */}
                <div className="rounded-2xl bg-surface-light p-3.5 text-xs dark:bg-surface-dark space-y-2">
                  <div>
                    <span className="font-bold uppercase tracking-wider text-slate-500">
                      {tText(lang, 'causeLabel')}:{' '}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {causeText}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-teal-600" />
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {tText(lang, 'rehabStartLabel')}:
                      </span>
                      {!isCompleted ? (
                        <input
                          type="date"
                          value={p.rehabStartDate || ''}
                          disabled={busyId === p.id}
                          onChange={(e) => handleStartDateUpdate(p, e.target.value)}
                          className="rounded-lg border border-teal-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 dark:border-teal-800 dark:bg-surface-darkCard dark:text-white"
                        />
                      ) : (
                        <span className="font-bold text-slate-800 dark:text-white">
                          {p.rehabStartDate ? formatDateDisplay(p.rehabStartDate, lang) : '—'}
                        </span>
                      )}
                    </div>

                    <span className="rounded-lg bg-white px-2 py-0.5 font-bold text-sandal-700 dark:bg-surface-darkCard dark:text-sandal-300">
                      {tText(lang, 'visitsCount', { count: p.totalVisits })}
                    </span>
                  </div>

                  {isCompleted && p.rehabCompletedDate && (
                    <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {tText(lang, 'rehabCompletedOnLabel')}: {formatDateDisplay(p.rehabCompletedDate, lang)}
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <div className="flex justify-end">
                  {!isCompleted ? (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleMarkCompleted(p)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{tText(lang, 'markTreatmentCompleted')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleMoveToRehab(p)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 text-xs font-bold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      <HeartPulse className="h-4 w-4" />
                      <span>{tText(lang, 'moveToRehabBtn')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
