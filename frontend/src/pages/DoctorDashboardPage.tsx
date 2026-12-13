import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  GripVertical,
  HeartPulse,
  KeyRound,
  LogOut,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  Users,
  X,
  XCircle,
  UserX
} from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimeDoctor } from '../components/AnimeDoctor';
import { SukhamLogo } from '../components/SukhamLogo';
import { TopControls } from '../components/TopControls';
import { BlockedTimesView } from '../components/doctor/BlockedTimesView';
import { ChangePasswordView } from '../components/doctor/ChangePasswordView';
import { NewBookingModal } from '../components/doctor/NewBookingModal';
import { PatientsView } from '../components/doctor/PatientsView';
import { RehabView } from '../components/doctor/RehabView';
import { RescheduleModal } from '../components/doctor/RescheduleModal';
import { SettingsView } from '../components/doctor/SettingsView';
import { useApp } from '../context/AppContext';
import { tText, translateBodyArea } from '../i18n/translations';
import {
  AppointmentStatus,
  DashboardStats,
  DaySlotsResponse,
  DoctorAppointment,
  TreatmentStatus
} from '../types';
import { api, ApiError, getStoredAuth, setStoredAuth } from '../utils/api';
import {
  addDays,
  formatDateDisplay,
  formatDateParts,
  formatTime12h,
  getTodayIst,
  getWeekDates
} from '../utils/istDate';

type DoctorTab = 'today' | 'week' | 'rehab' | 'patients' | 'blocks' | 'settings' | 'password';

const STATUS_BADGE: Record<AppointmentStatus, string> = {
  BOOKED: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200',
  DONE: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  CANCELLED: 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
  NO_SHOW: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
};

interface DoctorDashboardPageProps {
  initialTab?: DoctorTab;
}

export const DoctorDashboardPage: React.FC<DoctorDashboardPageProps> = ({ initialTab = 'today' }) => {
  const { lang } = useApp();
  const navigate = useNavigate();
  const auth = getStoredAuth();

  const [tab, setTab] = useState<DoctorTab>(initialTab);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIst());
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<DoctorAppointment[]>([]);
  const [weekAppointments, setWeekAppointments] = useState<DoctorAppointment[]>([]);
  const [daySlots, setDaySlots] = useState<DaySlotsResponse | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedAppt, setSelectedAppt] = useState<DoctorAppointment | null>(null);

  const [notesDraft, setNotesDraft] = useState<string>('');
  const [notesSavedToast, setNotesSavedToast] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>('');

  const [newBookingOpen, setNewBookingOpen] = useState<boolean>(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<DoctorAppointment | null>(null);
  const [draggedApptId, setDraggedApptId] = useState<number | null>(null);

  if (!auth) {
    return <Navigate to="/doctor/login" replace />;
  }

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const loadDayData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const todayIst = getTodayIst();
      const [appts, st, slots, upcoming] = await Promise.all([
        api.getDoctorAppointments(selectedDate, selectedDate),
        api.getStats(selectedDate),
        api.getSlots(selectedDate, 30),
        api.getDoctorAppointments(todayIst, addDays(todayIst, 14))
      ]);
      setActionError('');
      setAppointments(appts);
      setStats(st);
      setDaySlots(slots);
      setUpcomingAppointments(upcoming.filter((a) => a.status === 'BOOKED'));
      setSelectedAppt((prev) => (prev ? appts.find((a) => a.id === prev.id) || appts[0] || null : appts[0] || null));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/doctor/login', { replace: true });
      } else if (!silent) {
        setActionError(err instanceof ApiError ? err.message : 'Unable to load appointments. Please refresh.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [selectedDate, navigate]);

  const loadWeekData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const appts = await api.getDoctorAppointments(weekDates[0], weekDates[6]);
      setActionError('');
      setWeekAppointments(appts);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/doctor/login', { replace: true });
      } else if (!silent) {
        setActionError(err instanceof ApiError ? err.message : 'Unable to load weekly schedule. Please refresh.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [weekDates, navigate]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab === 'today') loadDayData();
    if (tab === 'week') loadWeekData();
  }, [tab, loadDayData, loadWeekData]);

  // Keep schedule synced with new online patient bookings on tab focus and every 15s
  useEffect(() => {
    if (tab !== 'today' && tab !== 'week') return;
    const refreshSilently = () => {
      if (document.visibilityState !== 'visible') return;
      if (tab === 'today') loadDayData(true);
      if (tab === 'week') loadWeekData(true);
    };
    const timer = window.setInterval(refreshSilently, 15000);
    window.addEventListener('focus', refreshSilently);
    document.addEventListener('visibilitychange', refreshSilently);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshSilently);
      document.removeEventListener('visibilitychange', refreshSilently);
    };
  }, [tab, loadDayData, loadWeekData]);

  useEffect(() => {
    setNotesDraft(selectedAppt?.doctorNotes || '');
    setNotesSavedToast(false);
  }, [selectedAppt?.id]);

  // Laptop keyboard shortcuts: N = new appointment, Left/Right arrows = change day
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNewBookingOpen(true);
      } else if (e.key === 'ArrowLeft') {
        setSelectedDate((d) => addDays(d, tab === 'week' ? -7 : -1));
      } else if (e.key === 'ArrowRight') {
        setSelectedDate((d) => addDays(d, tab === 'week' ? 7 : 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab]);

  const handleStatusChange = async (id: number, status: AppointmentStatus) => {
    setActionError('');
    try {
      const updated = await api.updateAppointmentStatus(id, status);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      setWeekAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      if (selectedAppt?.id === id) setSelectedAppt(updated);
      api.getStats(selectedDate).then(setStats).catch(() => {});
      api.getSlots(selectedDate, 30).then(setDaySlots).catch(() => {});
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update status.');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedAppt) return;
    setActionError('');
    try {
      const updated = await api.updateDoctorNotes(selectedAppt.id, notesDraft);
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedAppt(updated);
      setNotesSavedToast(true);
      setTimeout(() => setNotesSavedToast(false), 2500);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to save notes.');
    }
  };

  const handleSetPatientRehab = async (appt: DoctorAppointment, nextStatus: TreatmentStatus) => {
    setActionError('');
    try {
      const updatedPatient = await api.updatePatientRehab(appt.patientId, {
        treatmentStatus: nextStatus
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a.patientId === appt.patientId
            ? {
                ...a,
                patientTreatmentStatus: updatedPatient.treatmentStatus,
                patientRehabDays: updatedPatient.rehabDays
              }
            : a
        )
      );
      setSelectedAppt((prev) =>
        prev && prev.patientId === appt.patientId
          ? {
              ...prev,
              patientTreatmentStatus: updatedPatient.treatmentStatus,
              patientRehabDays: updatedPatient.rehabDays
            }
          : prev
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update patient rehab status.');
    }
  };

  // Drag-and-drop reschedule handler (laptop)
  const handleDropOnTimeSlot = async (targetStartTime: string) => {
    if (!draggedApptId) return;
    const targetAppt = appointments.find((a) => a.id === draggedApptId);
    setDraggedApptId(null);
    if (!targetAppt) return;
    setActionError('');
    try {
      const updated = await api.rescheduleDoctorAppointment(targetAppt.id, {
        date: selectedDate,
        startTime: targetStartTime,
        durationMinutes: targetAppt.durationMinutes
      });
      setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedAppt(updated);
      loadDayData();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Cannot move appointment to that slot.');
    }
  };

  const handleLogout = () => {
    setStoredAuth(null);
    navigate('/doctor/login', { replace: true });
  };

  const navItems: { id: DoctorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: tText(lang, 'navToday'), icon: <Calendar className="h-5 w-5" /> },
    { id: 'week', label: tText(lang, 'navWeek'), icon: <CalendarDays className="h-5 w-5" /> },
    { id: 'rehab', label: tText(lang, 'navRehab'), icon: <HeartPulse className="h-5 w-5" /> },
    { id: 'patients', label: tText(lang, 'navPatients'), icon: <Users className="h-5 w-5" /> },
    { id: 'blocks', label: tText(lang, 'navBlocks'), icon: <CalendarOff className="h-5 w-5" /> },
    { id: 'settings', label: tText(lang, 'navSettings'), icon: <Settings className="h-5 w-5" /> },
    { id: 'password', label: tText(lang, 'navPassword'), icon: <KeyRound className="h-5 w-5" /> }
  ];
  const mobileNavItems = navItems.filter((item) => item.id !== 'password');

  const freeSlotsForDrag = daySlots
    ? [...daySlots.morningSlots, ...daySlots.eveningSlots].filter((s) => s.available)
    : [];

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark lg:flex">
      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-teal-100 lg:bg-white/90 lg:p-5 dark:lg:border-teal-900/60 dark:lg:bg-surface-darkCard">
        <div className="mb-8">
          <SukhamLogo />
          <div className="mt-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
            {auth.name === 'Dr. Sukham' ? 'Dr. Baskar' : auth.name}
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-teal-950/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-6 space-y-3 border-t border-teal-100 pt-4 dark:border-teal-900/50">
          <TopControls />
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-rose-200 px-3.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/30"
          >
            <LogOut className="h-4 w-4" />
            <span>{tText(lang, 'logoutBtn')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 pb-24 lg:pb-8">
        {/* Mobile/Tablet Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-teal-100 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-teal-900/60 dark:bg-surface-darkCard/90 lg:hidden">
          <SukhamLogo compact />
          <div className="flex items-center gap-2">
            <TopControls />
            <button
              type="button"
              onClick={() => setTab('password')}
              aria-label={tText(lang, 'changePasswordTitle')}
              title={tText(lang, 'changePasswordTitle')}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                tab === 'password'
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-teal-200 text-teal-700 dark:border-teal-800 dark:text-teal-300'
              }`}
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 text-rose-600 dark:border-rose-900/60 dark:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl p-4 sm:p-6 space-y-5">
          {/* Print Header */}
          <div className="hidden print-only mb-4 border-b pb-3">
            <h1 className="text-xl font-bold">SUKHAM Physio Care — Daily Schedule</h1>
            <p className="text-sm">{formatDateDisplay(selectedDate, lang)}</p>
          </div>

          <div className="no-print">
            <AnimeDoctor
              pose="proud"
              lang={lang}
              messageEn={`Welcome back, ${auth.name === 'Dr. Sukham' ? 'Dr. Baskar' : auth.name}! ${stats?.doneCount ?? 0} visits healed & ${stats?.bookedCount ?? 0} upcoming on ${formatDateDisplay(selectedDate, 'en')}.`}
              messageTa={`வணக்கம் ${auth.name === 'Dr. Sukham' ? 'மருத்துவர் பாஸ்கர்' : auth.name}! ${stats?.doneCount ?? 0} சிகிச்சைகள் முடிந்தன, ${stats?.bookedCount ?? 0} வரவுள்ளன. சிறப்பாக சேவை செய்யலாம்!`}
              compact
              walkIn={false}
            />
          </div>

          {(tab === 'today' || tab === 'week') && (
            <>
              {/* Toolbar: Date Picker + Quick Actions */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => addDays(d, tab === 'week' ? -7 : -1))}
                    aria-label="Previous day"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-teal-200 bg-white text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-teal-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none dark:border-teal-800 dark:bg-surface-darkCard dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => addDays(d, tab === 'week' ? 7 : 1))}
                    aria-label="Next day"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-teal-200 bg-white text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(getTodayIst())}
                    className="hidden sm:inline-flex min-h-[44px] items-center rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                  >
                    {tText(lang, 'navToday')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(addDays(getTodayIst(), 1))}
                    className="hidden sm:inline-flex min-h-[44px] items-center rounded-xl border border-teal-200 bg-white px-3 text-xs font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    {tText(lang, 'tomorrowBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => (tab === 'week' ? loadWeekData() : loadDayData())}
                    aria-label={tText(lang, 'refreshBtn')}
                    title={tText(lang, 'refreshBtn')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    <span className="hidden md:inline">{tText(lang, 'refreshBtn')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      api.exportCsv(
                        tab === 'week' ? weekDates[0] : selectedDate,
                        tab === 'week' ? weekDates[6] : selectedDate
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    <Download className="h-4 w-4" />
                    <span className="hidden sm:inline">{tText(lang, 'exportCsvBtn')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-darkCard dark:text-teal-200"
                  >
                    <Printer className="h-4 w-4" />
                    <span>{tText(lang, 'printScheduleBtn')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewBookingOpen(true)}
                    className="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sandal-500 px-4 text-xs font-bold text-white shadow-sm hover:bg-sandal-600"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{tText(lang, 'addAppointmentBtn')}</span>
                  </button>
                </div>
              </div>

              {actionError && (
                <div className="no-print flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}
            </>
          )}

          {tab === 'today' && (
            <>
              {/* Stat Cards */}
              <div className="no-print grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="glass-card rounded-2xl p-4">
                  <div className="text-xs font-semibold text-slate-500">{tText(lang, 'statTotalToday')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-teal-700 dark:text-teal-300">
                    {stats?.totalAppointments ?? 0}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <div className="text-xs font-semibold text-slate-500">{tText(lang, 'statFreeSlots')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {stats?.freeSlotsLeft ?? 0}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <div className="text-xs font-semibold text-slate-500">{tText(lang, 'statCancelled')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-slate-700 dark:text-slate-200">
                    {stats?.cancelledCount ?? 0}
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <div className="text-xs font-semibold text-slate-500">{tText(lang, 'statNoShow')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-sandal-600 dark:text-sandal-400">
                    {stats?.noShowCount ?? 0}
                  </div>
                </div>
              </div>

              {/* Centre Timeline + Right Details Panel (Laptop) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-7 space-y-3">
                  <div className="no-print hidden items-center justify-between text-xs text-slate-500 lg:flex">
                    <span>{tText(lang, 'dragHint')}</span>
                    <span>{tText(lang, 'shortcutHint')}</span>
                  </div>

                  {loading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                      ))}
                    </div>
                  ) : appointments.length === 0 ? (
                    <div className="glass-card rounded-3xl p-8 text-center text-sm text-slate-500">
                      {tText(lang, 'noAppointmentsDay')}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {appointments.map((appt) => {
                        const isSelected = selectedAppt?.id === appt.id;
                        return (
                          <div
                            key={appt.id}
                            draggable={appt.status === 'BOOKED'}
                            onDragStart={() => setDraggedApptId(appt.id)}
                            onDragEnd={() => setDraggedApptId(null)}
                            onClick={() => setSelectedAppt(appt)}
                            className={`glass-card cursor-pointer rounded-2xl p-4 transition ${
                              isSelected ? 'ring-2 ring-teal-500' : 'hover:border-teal-300'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5">
                                {appt.status === 'BOOKED' && (
                                  <GripVertical className="mt-1 hidden h-4 w-4 shrink-0 cursor-grab text-slate-400 lg:block" />
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-extrabold text-slate-900 dark:text-white">
                                      {appt.patientName}
                                    </span>
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                      {tText(lang, `source${appt.source}`)}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300">
                                      <Clock className="h-3.5 w-3.5" />
                                      {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)} ({appt.durationMinutes}m)
                                    </span>
                                    <span>{translateBodyArea(lang, appt.problemArea)}</span>
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                  STATUS_BADGE[appt.status]
                                }`}
                              >
                                {tText(lang, `status${appt.status}`)}
                              </span>
                            </div>

                            {/* One-click quick actions */}
                            <div
                              className="no-print mt-3 flex flex-wrap gap-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {appt.status !== 'DONE' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'DONE')}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-50 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {tText(lang, 'markDone')}
                                </button>
                              )}
                              {appt.status !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'CANCELLED')}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  {tText(lang, 'markCancel')}
                                </button>
                              )}
                              {appt.status !== 'NO_SHOW' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'NO_SHOW')}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-amber-50 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
                                >
                                  <UserX className="h-3.5 w-3.5" />
                                  {tText(lang, 'markNoShow')}
                                </button>
                              )}
                              {appt.status !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => setRescheduleTarget(appt)}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-teal-200 bg-white px-3 text-xs font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-800 dark:bg-surface-dark dark:text-teal-200"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  {tText(lang, 'rescheduleBtn')}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Upcoming Patient Bookings across other days (so online bookings for tomorrow/future days are immediately visible) */}
                  {(() => {
                    const otherUpcoming = upcomingAppointments.filter((a) => a.date !== selectedDate);
                    if (otherUpcoming.length === 0) return null;
                    return (
                      <div className="no-print glass-card rounded-3xl p-4 space-y-3 border border-teal-200/80 dark:border-teal-800/70">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                            {tText(lang, 'upcomingSectionTitle')} ({otherUpcoming.length})
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tText(lang, 'upcomingTapHint')}
                          </span>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {otherUpcoming.map((up) => (
                            <button
                              key={up.id}
                              type="button"
                              onClick={() => {
                                setSelectedDate(up.date);
                                setSelectedAppt(up);
                              }}
                              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-white/80 px-3.5 py-2.5 text-left transition hover:border-teal-400 hover:bg-teal-50/60 dark:border-teal-900/60 dark:bg-surface-dark/70 dark:hover:bg-teal-950/40"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                                    {up.patientName}
                                  </span>
                                  <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                                    {tText(lang, `source${up.source}`)}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {formatDateDisplay(up.date, lang)} · {formatTime12h(up.startTime)} · {translateBodyArea(lang, up.problemArea)}
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-teal-600" />
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Drop targets for laptop drag-and-drop rescheduling */}
                  {draggedApptId && freeSlotsForDrag.length > 0 && (
                    <div className="no-print hidden lg:block rounded-2xl border-2 border-dashed border-teal-400 bg-teal-50/70 p-4 dark:bg-teal-950/40">
                      <div className="mb-2 text-xs font-bold text-teal-800 dark:text-teal-200">
                        Drop on an open slot to reschedule:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {freeSlotsForDrag.map((s) => (
                          <div
                            key={s.startTime}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropOnTimeSlot(s.startTime)}
                            className="rounded-xl border border-emerald-400 bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-900"
                          >
                            {formatTime12h(s.startTime)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Appointment Details Panel (Desktop) */}
                <aside className="no-print hidden lg:block lg:col-span-5 sticky top-6">
                  <div className="glass-card rounded-3xl p-6">
                    {!selectedAppt ? (
                      <div className="py-12 text-center text-sm text-slate-500">
                        {tText(lang, 'selectApptHint')}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                              {selectedAppt.patientName}
                            </h3>
                            <a
                              href={`tel:${selectedAppt.phone}`}
                              className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300"
                            >
                              <Phone className="h-4 w-4" />
                              {selectedAppt.phone}
                            </a>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                              STATUS_BADGE[selectedAppt.status]
                            }`}
                          >
                            {tText(lang, `status${selectedAppt.status}`)}
                          </span>
                        </div>

                        <div className="rounded-2xl bg-surface-light p-3.5 text-sm dark:bg-surface-dark space-y-1.5">
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {formatDateDisplay(selectedAppt.date, lang)} · {formatTime12h(selectedAppt.startTime)} –{' '}
                            {formatTime12h(selectedAppt.endTime)}
                          </div>
                          <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                            {translateBodyArea(lang, selectedAppt.problemArea)} ({selectedAppt.durationMinutes} min)
                          </div>
                          <p className="pt-1 text-slate-600 dark:text-slate-300">{selectedAppt.description}</p>
                        </div>

                        {/* Patient Rehab Progress: Move to Rehab / Completed */}
                        <div className="space-y-2.5 rounded-2xl border border-teal-100 bg-teal-50/60 p-3 dark:border-teal-900/50 dark:bg-teal-950/30">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                selectedAppt.patientTreatmentStatus === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                                  : selectedAppt.patientTreatmentStatus === 'IN_REHAB'
                                  ? 'bg-teal-600 text-white'
                                  : 'bg-white text-slate-700 dark:bg-surface-dark dark:text-slate-200'
                              }`}
                            >
                              {selectedAppt.patientTreatmentStatus === 'COMPLETED'
                                ? tText(lang, 'rehabCompleted')
                                : selectedAppt.patientTreatmentStatus === 'IN_REHAB'
                                ? `${tText(lang, 'movedToRehabBadge')} · ${tText(lang, 'rehabDayCount', {
                                    days: selectedAppt.patientRehabDays
                                  })}`
                                : tText(lang, 'rehabGeneral')}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {selectedAppt.patientTreatmentStatus !== 'IN_REHAB' && (
                              <button
                                type="button"
                                onClick={() => handleSetPatientRehab(selectedAppt, 'IN_REHAB')}
                                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white transition hover:bg-teal-700"
                              >
                                <HeartPulse className="h-3.5 w-3.5" />
                                <span>{tText(lang, 'moveToRehabBtn')}</span>
                              </button>
                            )}
                            {selectedAppt.patientTreatmentStatus !== 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => handleSetPatientRehab(selectedAppt, 'COMPLETED')}
                                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{tText(lang, 'markTreatmentCompleted')}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                            {tText(lang, 'privateNotesLabel')}
                          </label>
                          <textarea
                            rows={4}
                            value={notesDraft}
                            onChange={(e) => setNotesDraft(e.target.value)}
                            placeholder={tText(lang, 'privateNotesPlaceholder')}
                            className="w-full rounded-2xl border border-teal-200 bg-white p-3 text-sm outline-none focus:border-teal-500 dark:border-teal-800 dark:bg-surface-dark dark:text-white"
                          />
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs font-semibold text-emerald-600">
                              {notesSavedToast ? tText(lang, 'notesSaved') : ''}
                            </span>
                            <button
                              type="button"
                              onClick={handleSaveNotes}
                              className="min-h-[42px] rounded-xl bg-teal-600 px-4 text-xs font-bold text-white hover:bg-teal-700"
                            >
                              {tText(lang, 'saveNotesBtn')}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </aside>
              </div>
            </>
          )}

          {tab === 'week' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-7">
              {weekDates.map((d) => {
                const parts = formatDateParts(d, lang);
                const dayItems = weekAppointments.filter((a) => a.date === d);
                const isToday = d === getTodayIst();
                return (
                  <div
                    key={d}
                    className={`glass-card flex flex-col rounded-2xl p-3 ${
                      isToday ? 'ring-2 ring-teal-500' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(d);
                        setTab('today');
                      }}
                      className="mb-2.5 flex items-center justify-between border-b border-teal-100 pb-2 text-left dark:border-teal-900/50"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase text-teal-700 dark:text-teal-300">
                          {parts.weekday}
                        </div>
                        <div className="text-base font-extrabold text-slate-900 dark:text-white">
                          {parts.day} {parts.month}
                        </div>
                      </div>
                      <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                        {dayItems.filter((i) => i.status !== 'CANCELLED').length}
                      </span>
                    </button>

                    <div className="space-y-2">
                      {dayItems.length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-400">—</div>
                      ) : (
                        dayItems.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-xl border p-2 text-xs ${STATUS_BADGE[item.status]}`}
                          >
                            <div className="font-bold">{formatTime12h(item.startTime)}</div>
                            <div className="truncate font-semibold">{item.patientName}</div>
                            <div className="truncate opacity-80">
                              {translateBodyArea(lang, item.problemArea)}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'rehab' && <RehabView />}
          {tab === 'patients' && <PatientsView />}
          {tab === 'blocks' && <BlockedTimesView onChanged={loadDayData} />}
          {tab === 'settings' && <SettingsView onOpenChangePassword={() => setTab('password')} />}
          {tab === 'password' && <ChangePasswordView />}
        </div>
      </div>

      {/* Mobile Appointment Notes Modal when tapped on < lg */}
      {selectedAppt && tab === 'today' && (
        <div className="fixed inset-x-0 bottom-16 z-30 p-3 lg:hidden pointer-events-none">
          <div className="pointer-events-auto glass-card mx-auto max-w-lg rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                {selectedAppt.patientName} · {selectedAppt.phone}
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{selectedAppt.description}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedAppt.patientTreatmentStatus !== 'IN_REHAB' && (
                <button
                  type="button"
                  onClick={() => handleSetPatientRehab(selectedAppt, 'IN_REHAB')}
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-xl bg-teal-600 px-2.5 text-[11px] font-bold text-white"
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                  <span>{tText(lang, 'moveToRehabBtn')}</span>
                </button>
              )}
              {selectedAppt.patientTreatmentStatus !== 'COMPLETED' && (
                <button
                  type="button"
                  onClick={() => handleSetPatientRehab(selectedAppt, 'COMPLETED')}
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 text-[11px] font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{tText(lang, 'markTreatmentCompleted')}</span>
                </button>
              )}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder={tText(lang, 'privateNotesPlaceholder')}
                className="min-h-[42px] flex-1 rounded-xl border border-teal-200 bg-white px-3 text-xs dark:border-teal-800 dark:bg-surface-dark dark:text-white"
              />
              <button
                type="button"
                onClick={handleSaveNotes}
                className="min-h-[42px] rounded-xl bg-teal-600 px-3 text-xs font-bold text-white"
              >
                {notesSavedToast ? '✓' : tText(lang, 'saveNotesBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Add Appointment Button (Mobile/Tablet) */}
      <button
        type="button"
        onClick={() => setNewBookingOpen(true)}
        aria-label={tText(lang, 'addAppointmentBtn')}
        className="no-print fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-sandal-500 text-white shadow-xl transition hover:bg-sandal-600 active:scale-95 lg:hidden"
      >
        <Plus className="h-7 w-7" />
      </button>

      {/* Mobile Bottom Navigation Bar (< 1024px) */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-teal-100 bg-white/95 backdrop-blur-md dark:border-teal-900/60 dark:bg-surface-darkCard/95 lg:hidden">
        {mobileNavItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
                active ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <NewBookingModal
        open={newBookingOpen}
        defaultDate={selectedDate}
        onClose={() => setNewBookingOpen(false)}
        onCreated={() => {
          loadDayData();
          if (tab === 'week') loadWeekData();
        }}
      />

      <RescheduleModal
        appointment={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        onRescheduled={() => {
          loadDayData();
          if (tab === 'week') loadWeekData();
        }}
      />
    </div>
  );
};
