import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Circle, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tText } from '../../i18n/translations';
import { api, ApiError } from '../../utils/api';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggleShow: () => void;
  autoComplete: string;
}

const PasswordField: React.FC<PasswordInputProps> = ({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  autoComplete
}) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[48px] w-full rounded-xl border border-teal-200 bg-surface-light pl-3.5 pr-11 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
      />
      <button
        type="button"
        onClick={onToggleShow}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950/60"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  </div>
);

export const ChangePasswordView: React.FC = () => {
  const { lang } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const rules = useMemo(() => {
    const hasMinLen = newPassword.length >= 12;
    const hasCase = /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9\s]/.test(newPassword);
    const matches = newPassword.length > 0 && newPassword === confirmNewPassword;
    return { hasMinLen, hasCase, hasNumber, hasSpecial, matches };
  }, [newPassword, confirmNewPassword]);

  const allRulesValid =
    rules.hasMinLen && rules.hasCase && rules.hasNumber && rules.hasSpecial && rules.matches;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmNewPassword) {
      setError(tText(lang, 'passwordMismatchError'));
      return;
    }

    if (!rules.hasMinLen || !rules.hasCase || !rules.hasNumber || !rules.hasSpecial) {
      setError(tText(lang, 'passwordWeakError'));
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setSuccess(tText(lang, 'passwordUpdatedSuccess'));
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          const firstFieldMsg = Object.values(err.fieldErrors)[0];
          setError(firstFieldMsg || err.message);
        } else {
          setError(err.message);
        }
      } else {
        setError('Unable to update password. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const ruleItems = [
    { ok: rules.hasMinLen, label: tText(lang, 'passwordRuleLength') },
    { ok: rules.hasCase, label: tText(lang, 'passwordRuleCase') },
    { ok: rules.hasNumber, label: tText(lang, 'passwordRuleNumber') },
    { ok: rules.hasSpecial, label: tText(lang, 'passwordRuleSpecial') },
    { ok: rules.matches, label: tText(lang, 'passwordRuleMatch') }
  ];

  return (
    <form onSubmit={handleSubmit} className="glass-card max-w-xl rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {tText(lang, 'changePasswordTitle')}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {tText(lang, 'changePasswordSubtitle')}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <PasswordField
        id="current-password"
        label={tText(lang, 'currentPasswordLabel')}
        value={currentPassword}
        onChange={setCurrentPassword}
        show={showCurrent}
        onToggleShow={() => setShowCurrent((v) => !v)}
        autoComplete="current-password"
      />

      <PasswordField
        id="new-password"
        label={tText(lang, 'newPasswordLabel')}
        value={newPassword}
        onChange={setNewPassword}
        show={showNew}
        onToggleShow={() => setShowNew((v) => !v)}
        autoComplete="new-password"
      />

      <PasswordField
        id="confirm-new-password"
        label={tText(lang, 'confirmNewPasswordLabel')}
        value={confirmNewPassword}
        onChange={setConfirmNewPassword}
        show={showConfirm}
        onToggleShow={() => setShowConfirm((v) => !v)}
        autoComplete="new-password"
      />

      <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-3.5 dark:border-teal-900/60 dark:bg-teal-950/30">
        <ul className="space-y-1.5 text-xs">
          {ruleItems.map((item) => (
            <li
              key={item.label}
              className={`flex items-center gap-2 font-medium ${
                item.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.ok ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 opacity-60" />
              )}
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="submit"
        disabled={submitting || !currentPassword || !allRulesValid}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        <KeyRound className="h-4 w-4" />
        <span>{submitting ? tText(lang, 'changingPasswordBtn') : tText(lang, 'changePasswordBtn')}</span>
      </button>
    </form>
  );
};
