import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  Phone,
  Save,
  Search,
  User
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText, translateBodyArea } from '../../i18n/translations';
import { PatientHistory, PatientSummary, TreatmentStatus } from '../../types';
import { api, ApiError } from '../../utils/api';
import { formatDateDisplay, formatTime12h } from '../../utils/istDate';

export const PatientsView: React.FC = () => {
  const { lang } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TreatmentStatus>('ALL');
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedHistory, setSelectedHistory] = useState<PatientHistory | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [rehabStartInput, setRehabStartInput] = useState('');
  const [rehabPlanInput, setRehabPlanInput] = useState('');
  const [savingRehab, setSavingRehab] = useState(false);
  const [rehabToast, setRehabToast] = useState('');
  const [rehabError, setRehabError] = useState('');

  const loadPatients = () => {
    setLoading(true);
    api
      .searchPatients(query)
      .then(setPatients)
      .catch(() => setPatients([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients();
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const openHistory = async (patientId: number) => {
    setLoadingHistory(true);
    setRehabToast('');
    setRehabError('');
    try {
      const h = await api.getPatientHistory(patientId);
      setSelectedHistory(h);
      setRehabStartInput(h.patient.rehabStartDate || '');
      setRehabPlanInput(h.patient.rehabPlan || h.patient.latestCause || '');
    } catch {
      setSelectedHistory(null);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleUpdateRehab = async (nextStatus: TreatmentStatus, targetPatient?: PatientSummary) => {
    const p = targetPatient || selectedHistory?.patient;
    if (!p) return;
    setSavingRehab(true);
    setRehabToast('');
    setRehabError('');
    try {
      const updated = await api.updatePatientRehab(p.id, {
        treatmentStatus: nextStatus,
        rehabStartDate: targetPatient ? p.rehabStartDate : rehabStartInput || null,
        rehabPlan: targetPatient ? p.rehabPlan || p.latestCause || undefined : rehabPlanInput
      });
      if (selectedHistory && selectedHistory.patient.id === updated.id) {
        setSelectedHistory({ ...selectedHistory, patient: updated });
        setRehabStartInput(updated.rehabStartDate || '');
        setRehabPlanInput(updated.rehabPlan || '');
      }
      setPatients((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setRehabToast(tText(lang, 'rehabSavedMsg'));
    } catch (err) {
      setRehabError(err instanceof ApiError ? err.message : 'Unable to update patient status.');
    } finally {
      setSavingRehab(false);
    }
  };

  const inRehabCount = useMemo(
    () => patients.filter((p) => p.treatmentStatus === 'IN_REHAB').length,
    [patients]
  );
  const completedCount = useMemo(
    () => patients.filter((p) => p.treatmentStatus === 'COMPLETED').length,
    [patients]
  );
  const filteredPatients = useMemo(() => {
    if (statusFilter === 'ALL') return patients;
    return patients.filter((p) => p.treatmentStatus === statusFilter);
  }, [patients, statusFilter]);

  const renderStatusBadge = (p: PatientSummary) => {
    if (p.treatmentStatus === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
          <Award className="h-3 w-3" />
          {tText(lang, 'rehabCompleted')}
        </span>
      );
    }
    if (p.treatmentStatus === 'IN_REHAB') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-900/60 dark:text-teal-200">
          <Activity className="h-3 w-3" />
          {tText(lang, 'rehabInRehab')} · {tText(lang, 'rehabDayCount', { days: p.rehabDays })}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {tText(lang, 'rehabGeneral')}
      </span>
    );
  };

  if (selectedHistory) {
    const p = selectedHistory.patient;
    const isCompleted = p.treatmentStatus === 'COMPLETED';
    const isRehab = p.treatmentStatus === 'IN_REHAB';

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedHistory(null)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 text-sm font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{tText(lang, 'backBtn')}</span>
        </button>

        <div className="glass-card rounded-3xl p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{p.name}</h2>
                {renderStatusBadge(p)}
              </div>
              <a
                href={`tel:${p.phone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300"
              >
                <Phone className="h-4 w-4" />
                {p.phone}
              </a>
            </div>
            <span className="rounded-full bg-sandal-100 px-3 py-1 text-xs font-bold text-sandal-700 dark:bg-sandal-950/50 dark:text-sandal-300">
              {tText(lang, 'visitsCount', { count: p.totalVisits })}
            </span>
          </div>

          {rehabToast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{rehabToast}</span>
            </div>
          )}
          {rehabError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {rehabError}
            </div>
          )}

          {/* Cause / Rehab Details */}
          <div className="grid grid-cols-1 gap-3 border-t border-teal-100 pt-4 dark:border-teal-900/50 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'rehabStartLabel')}
              </label>
              <input
                type="date"
                value={rehabStartInput}
                onChange={(e) => setRehabStartInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {tText(lang, 'rehabPlanLabel')}
              </label>
              <input
                type="text"
                maxLength={200}
                value={rehabPlanInput}
                onChange={(e) => setRehabPlanInput(e.target.value)}
                placeholder={tText(lang, 'rehabPlanPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
            </div>
          </div>

          {isCompleted && p.rehabCompletedDate && (
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {tText(lang, 'rehabCompletedOnLabel')}: {formatDateDisplay(p.rehabCompletedDate, lang)}
            </div>
          )}

          {/* Two clear actions: Move to Rehab & Completed */}
          <div className="flex flex-wrap gap-2.5">
            {!isRehab && (
              <button
                type="button"
                disabled={savingRehab}
                onClick={() => handleUpdateRehab('IN_REHAB')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-600 px-5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
              >
                <HeartPulse className="h-4 w-4" />
                <span>{tText(lang, 'moveToRehabBtn')}</span>
              </button>
            )}

            {!isCompleted && (
              <button
                type="button"
                disabled={savingRehab}
                onClick={() => handleUpdateRehab('COMPLETED')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{tText(lang, 'markTreatmentCompleted')}</span>
              </button>
            )}

            {isRehab && (
              <button
                type="button"
                disabled={savingRehab}
                onClick={() => handleUpdateRehab('IN_REHAB')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-4 text-xs font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50 dark:border-teal-800 dark:bg-surface-dark dark:text-teal-200"
              >
                <Save className="h-4 w-4" />
                <span>{tText(lang, 'saveRehabBtn')}</span>
              </button>
            )}
          </div>
        </div>

        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          {tText(lang, 'patientHistoryTitle')}
        </h3>

        <div className="space-y-3">
          {selectedHistory.appointments.map((appt) => (
            <div key={appt.id} className="glass-card rounded-2xl p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-sm font-bold text-slate-900 dark:text-white">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-teal-600" />
                    {formatDateDisplay(appt.date, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Clock className="h-4 w-4 text-sandal-500" />
                    {formatTime12h(appt.startTime)} ({appt.durationMinutes}m)
                  </span>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {tText(lang, `status${appt.status}`)}
                </span>
              </div>

              <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                {translateBodyArea(lang, appt.problemArea)}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{appt.description}</p>
              {appt.doctorNotes && (
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
                  <span className="font-bold">{tText(lang, 'privateNotesLabel')}: </span>
                  {appt.doctorNotes}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tText(lang, 'searchPatientsPlaceholder')}
            className="min-h-[48px] w-full rounded-2xl border border-teal-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-darkCard dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL' as const, label: `${tText(lang, 'rehabAll')} (${patients.length})` },
            { id: 'IN_REHAB' as const, label: `${tText(lang, 'rehabInRehab')} (${inRehabCount})` },
            { id: 'COMPLETED' as const, label: `${tText(lang, 'rehabCompleted')} (${completedCount})` }
          ].map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`min-h-[42px] shrink-0 rounded-xl border px-3.5 text-xs font-bold transition ${
                  active
                    ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                    : 'border-teal-200 bg-white text-slate-700 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-slate-200'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading || loadingHistory ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
          No patients found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredPatients.map((p) => (
            <div
              key={p.id}
              onClick={() => openHistory(p.id)}
              className="glass-card cursor-pointer rounded-2xl p-4 transition hover:border-teal-400 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/60 dark:text-teal-200">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-bold text-slate-900 dark:text-white">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.phone}</div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {renderStatusBadge(p)}
                  <span className="text-[11px] font-semibold text-slate-500">
                    {tText(lang, 'visitsCount', { count: p.totalVisits })}
                  </span>
                </div>
              </div>

              {(p.latestCause || p.rehabPlan) && (
                <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">{tText(lang, 'causeLabel')}: </span>
                  {p.rehabPlan || p.latestCause}
                </div>
              )}

              {/* Quick two options right on patient card */}
              <div
                className="flex flex-wrap gap-2 pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                {p.treatmentStatus !== 'IN_REHAB' && (
                  <button
                    type="button"
                    disabled={savingRehab}
                    onClick={() => handleUpdateRehab('IN_REHAB', p)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    <HeartPulse className="h-3.5 w-3.5" />
                    <span>{tText(lang, 'moveToRehabBtn')}</span>
                  </button>
                )}
                {p.treatmentStatus !== 'COMPLETED' && (
                  <button
                    type="button"
                    disabled={savingRehab}
                    onClick={() => handleUpdateRehab('COMPLETED', p)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{tText(lang, 'markTreatmentCompleted')}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
