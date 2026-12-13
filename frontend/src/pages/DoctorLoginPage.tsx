import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimeDoctor } from '../components/AnimeDoctor';
import { SukhamLogo } from '../components/SukhamLogo';
import { TopControls } from '../components/TopControls';
import { useApp } from '../context/AppContext';
import { tText } from '../i18n/translations';
import { api, ApiError, getStoredAuth, setStoredAuth } from '../utils/api';

export const DoctorLoginPage: React.FC = () => {
  const { lang } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [error, setError] = useState('');

  if (getStoredAuth()) {
    return <Navigate to="/doctor" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSlowNotice(false);
    setLoading(true);
    const slowTimer = window.setTimeout(() => setSlowNotice(true), 6000);
    try {
      const res = await api.login(email.trim(), password);
      setStoredAuth({
        token: res.token,
        expiresAt: res.expiresAt,
        name: res.name,
        email: res.email,
        role: res.role
      });
      navigate('/doctor', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in. Please check your connection and try again.');
    } finally {
      window.clearTimeout(slowTimer);
      setSlowNotice(false);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-50 via-surface-light to-sandal-50/40 dark:from-teal-950/30 dark:via-surface-dark dark:to-surface-dark">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-200 bg-white/80 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
        >
          <ArrowLeft className="h-4 w-4" />
          {tText(lang, 'backToBooking')}
        </Link>
        <TopControls />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card w-full max-w-md rounded-3xl p-6 sm:p-8"
        >
          <div className="mb-5 flex flex-col items-center text-center">
            <SukhamLogo />
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
              {tText(lang, 'doctorLoginTitle')}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tText(lang, 'doctorLoginSubtitle')}
            </p>
          </div>

          <div className="mb-5">
            <AnimeDoctor
              pose="proud"
              lang={lang}
              messageEn="Ready to heal & bring relief today!"
              messageTa="இன்று நோயாளிகளுக்கு நலம் அளிக்கத் தயார்!"
              voiceKey="doctor_proud"
              compact
              walkIn={false}
            />
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && slowNotice && (
            <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
              {tText(lang, 'wakingServerNotice')}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                {tText(lang, 'emailLabel')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-teal-200 bg-white pl-11 pr-4 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                {tText(lang, 'passwordLabel')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-teal-600" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-teal-200 bg-white pl-11 pr-12 text-base outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 min-h-[48px] w-full rounded-xl bg-teal-600 font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? tText(lang, 'signingIn') : tText(lang, 'signInBtn')}
            </button>
          </form>
        </motion.div>
      </main>
    </div>
  );
};
