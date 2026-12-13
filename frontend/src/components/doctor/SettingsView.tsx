import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText, WEEKDAY_LABELS } from '../../i18n/translations';
import { ClinicSettings } from '../../types';
import { api, ApiError } from '../../utils/api';

const DAYS_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

interface SettingsViewProps {
  onOpenChangePassword?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onOpenChangePassword }) => {
  const { lang, refreshClinicInfo } = useApp();
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setSettings({
          ...s,
          morningStart: s.morningStart ? s.morningStart.slice(0, 5) : '',
          morningEnd: s.morningEnd ? s.morningEnd.slice(0, 5) : '',
          eveningStart: s.eveningStart ? s.eveningStart.slice(0, 5) : '',
          eveningEnd: s.eveningEnd ? s.eveningEnd.slice(0, 5) : '',
          sundayMorningStart: s.sundayMorningStart ? s.sundayMorningStart.slice(0, 5) : '',
          sundayMorningEnd: s.sundayMorningEnd ? s.sundayMorningEnd.slice(0, 5) : ''
        });
      })
      .catch(() => setError('Failed to load clinic settings.'))
      .finally(() => setLoading(false));
  }, []);

  const toggleOffDay = (day: string) => {
    if (!settings) return;
    const exists = settings.offDays.includes(day);
    setSettings({
      ...settings,
      offDays: exists ? settings.offDays.filter((d) => d !== day) : [...settings.offDays, day]
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      const payload: ClinicSettings = {
        ...settings,
        morningStart: settings.morningStart || null,
        morningEnd: settings.morningEnd || null,
        eveningStart: settings.eveningStart || null,
        eveningEnd: settings.eveningEnd || null,
        sundayMorningStart: settings.sundayMorningStart || null,
        sundayMorningEnd: settings.sundayMorningEnd || null
      };
      const updated = await api.updateSettings(payload);
      setSettings({
        ...updated,
        morningStart: updated.morningStart ? updated.morningStart.slice(0, 5) : '',
        morningEnd: updated.morningEnd ? updated.morningEnd.slice(0, 5) : '',
        eveningStart: updated.eveningStart ? updated.eveningStart.slice(0, 5) : '',
        eveningEnd: updated.eveningEnd ? updated.eveningEnd.slice(0, 5) : '',
        sundayMorningStart: updated.sundayMorningStart ? updated.sundayMorningStart.slice(0, 5) : '',
        sundayMorningEnd: updated.sundayMorningEnd ? updated.sundayMorningEnd.slice(0, 5) : ''
      });
      await refreshClinicInfo();
      setSavedMsg(tText(lang, 'settingsSaved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return <div className="h-64 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />;
  }

  return (
    <form onSubmit={handleSave} className="glass-card max-w-3xl rounded-3xl p-5 sm:p-7 space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          {tText(lang, 'settingsTitle')}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {tText(lang, 'settingsSubtitle')}
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'morningStartLabel')}
          </label>
          <input
            type="time"
            value={settings.morningStart || ''}
            onChange={(e) => setSettings({ ...settings, morningStart: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'morningEndLabel')}
          </label>
          <input
            type="time"
            value={settings.morningEnd || ''}
            onChange={(e) => setSettings({ ...settings, morningEnd: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'eveningStartLabel')}
          </label>
          <input
            type="time"
            value={settings.eveningStart || ''}
            onChange={(e) => setSettings({ ...settings, eveningStart: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'eveningEndLabel')}
          </label>
          <input
            type="time"
            value={settings.eveningEnd || ''}
            onChange={(e) => setSettings({ ...settings, eveningEnd: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'sundayMorningStartLabel')}
          </label>
          <input
            type="time"
            value={settings.sundayMorningStart || ''}
            onChange={(e) => setSettings({ ...settings, sundayMorningStart: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'sundayMorningEndLabel')}
          </label>
          <input
            type="time"
            value={settings.sundayMorningEnd || ''}
            onChange={(e) => setSettings({ ...settings, sundayMorningEnd: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          {tText(lang, 'blockSizeLabel')}
        </label>
        <select
          value={settings.blockMinutes}
          onChange={(e) => setSettings({ ...settings, blockMinutes: Number(e.target.value) })}
          className="min-h-[44px] w-full max-w-xs rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
        >
          {[10, 15, 20, 30].map((b) => (
            <option key={b} value={b}>
              {b} {tText(lang, 'minLabel')}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          {tText(lang, 'offDaysLabel')}
        </label>
        <div className="flex flex-wrap gap-2">
          {DAYS_ORDER.map((day) => {
            const active = settings.offDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleOffDay(day)}
                className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-bold transition ${
                  active
                    ? 'border-sandal-500 bg-sandal-500 text-white'
                    : 'border-teal-200 bg-white text-slate-700 dark:border-teal-800 dark:bg-surface-dark dark:text-slate-200'
                }`}
              >
                {WEEKDAY_LABELS[day][lang]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'clinicNameLabel')}
          </label>
          <input
            type="text"
            required
            value={settings.clinicName}
            onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tText(lang, 'clinicPhoneLabel')}
          </label>
          <input
            type="text"
            required
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          {tText(lang, 'addressLabel')}
        </label>
        <input
          type="text"
          required
          value={settings.address}
          onChange={(e) => setSettings({ ...settings, address: e.target.value })}
          className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          {tText(lang, 'mapsLinkLabel')}
        </label>
        <input
          type="url"
          required
          value={settings.mapsLink}
          onChange={(e) => setSettings({ ...settings, mapsLink: e.target.value })}
          className="min-h-[44px] w-full rounded-xl border border-teal-200 bg-surface-light px-3 text-sm dark:border-teal-800 dark:bg-surface-dark dark:text-white"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] rounded-xl bg-teal-600 px-6 font-bold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {tText(lang, 'saveSettingsBtn')}
        </button>

        {onOpenChangePassword && (
          <button
            type="button"
            onClick={onOpenChangePassword}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal-200 px-5 font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-200 dark:hover:bg-teal-950/60"
          >
            <KeyRound className="h-4 w-4" />
            <span>{tText(lang, 'changePasswordTitle')}</span>
          </button>
        )}
      </div>
    </form>
  );
};
