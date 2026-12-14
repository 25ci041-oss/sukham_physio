import {
  BlockedTime,
  ClinicPublicInfo,
  ClinicSettings,
  DashboardStats,
  DaySlotsResponse,
  DoctorAppointment,
  LoginResponse,
  PatientHistory,
  PatientSummary,
  PublicAppointment,
  PublicLookupResponse,
  AppointmentStatus,
  BookingSource,
  TreatmentStatus
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const DEFAULT_REQUEST_TIMEOUT_MS = 30000;
const COLD_START_TIMEOUT_MS = 95000;

const AUTH_STORAGE_KEY = 'sukham_doctor_auth';

export interface StoredAuth {
  token: string;
  expiresAt: string;
  name: string;
  email: string;
  role: string;
}

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed.token || !parsed.expiresAt) return null;
    if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth | null) {
  if (!auth) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } else {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  }
}

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };

  if (authenticated) {
    const auth = getStoredAuth();
    if (!auth) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }
    headers['Authorization'] = `Bearer ${auth.token}`;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new ApiError(
        408,
        'REQUEST_TIMEOUT',
        'Server took too long to respond (it may be waking up). Please try again.'
      );
    }
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the clinic server. Please check your internet connection and try again.'
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get('content-type') || '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && authenticated) {
      setStoredAuth(null);
    }
    const fallbackMessage =
      res.status === 502 || res.status === 503 || res.status === 504
        ? 'Clinic server is temporarily unavailable or waking up. Please try again in a few seconds.'
        : 'Something went wrong. Please try again.';
    throw new ApiError(
      res.status,
      data?.code || 'API_ERROR',
      data?.message || fallbackMessage,
      data?.errors
    );
  }

  return data as T;
}

export const api = {
  getClinicInfo: () => request<ClinicPublicInfo>('/api/public/clinic-info', {}, false, COLD_START_TIMEOUT_MS),

  getSlots: (date: string, duration: number) =>
    request<DaySlotsResponse>(
      `/api/public/slots?date=${encodeURIComponent(date)}&duration=${duration}`,
      {},
      false,
      COLD_START_TIMEOUT_MS
    ),

  createPublicBooking: (payload: {
    patientName: string;
    phone: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    problemArea: string;
    description: string;
    consent: boolean;
  }) =>
    request<PublicAppointment>('/api/public/appointments', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  lookupByPhone: (phone: string) =>
    request<PublicLookupResponse>(`/api/public/appointments/lookup?phone=${encodeURIComponent(phone)}`),

  cancelPublicBooking: (id: number, phone: string) =>
    request<PublicAppointment>(`/api/public/appointments/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ phone })
    }),

  reschedulePublicBooking: (
    id: number,
    payload: { phone: string; date: string; startTime: string; durationMinutes: number }
  ) =>
    request<PublicAppointment>(`/api/public/appointments/${id}/reschedule`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),

  login: async (email: string, password: string) => {
    const data = await request<LoginResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password })
      },
      false,
      COLD_START_TIMEOUT_MS
    );
    if (!data?.token || !data?.expiresAt) {
      throw new ApiError(502, 'INVALID_RESPONSE', 'Unexpected login response from server. Please try again.');
    }
    return data;
  },

  getDoctorAppointments: (startDate: string, endDate: string) =>
    request<DoctorAppointment[]>(
      `/api/doctor/appointments?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
      {},
      true
    ),

  createDoctorAppointment: (payload: {
    patientName: string;
    phone: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    problemArea: string;
    description: string;
    source: BookingSource;
    doctorNotes?: string;
  }) =>
    request<DoctorAppointment>(
      '/api/doctor/appointments',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      true
    ),

  updateAppointmentStatus: (id: number, status: AppointmentStatus) =>
    request<DoctorAppointment>(
      `/api/doctor/appointments/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status })
      },
      true
    ),

  updateDoctorNotes: (id: number, doctorNotes: string) =>
    request<DoctorAppointment>(
      `/api/doctor/appointments/${id}/notes`,
      {
        method: 'PATCH',
        body: JSON.stringify({ doctorNotes })
      },
      true
    ),

  rescheduleDoctorAppointment: (
    id: number,
    payload: { date: string; startTime: string; durationMinutes?: number }
  ) =>
    request<DoctorAppointment>(
      `/api/doctor/appointments/${id}/reschedule`,
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      },
      true
    ),

  getStats: (date: string) =>
    request<DashboardStats>(`/api/doctor/stats?date=${encodeURIComponent(date)}`, {}, true),

  searchPatients: (q: string) =>
    request<PatientSummary[]>(`/api/doctor/patients?q=${encodeURIComponent(q)}`, {}, true),

  getPatientHistory: (patientId: number) =>
    request<PatientHistory>(`/api/doctor/patients/${patientId}/history`, {}, true),

  updatePatientRehab: (
    patientId: number,
    payload: {
      treatmentStatus: TreatmentStatus;
      rehabStartDate?: string | null;
      rehabPlan?: string;
    }
  ) =>
    request<PatientSummary>(
      `/api/doctor/patients/${patientId}/rehab`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload)
      },
      true
    ),

  getBlockedTimes: (startDate: string, endDate: string) =>
    request<BlockedTime[]>(
      `/api/doctor/blocked-times?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
      {},
      true
    ),

  createBlockedTimes: (payload: {
    startDate: string;
    endDate?: string;
    fromTime: string;
    toTime: string;
    reason: string;
  }) =>
    request<BlockedTime[]>(
      '/api/doctor/blocked-times',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      true
    ),

  deleteBlockedTime: (id: number) =>
    request<void>(`/api/doctor/blocked-times/${id}`, { method: 'DELETE' }, true),

  getSettings: () => request<ClinicSettings>('/api/doctor/settings', {}, true),

  updateSettings: (payload: ClinicSettings) =>
    request<ClinicSettings>(
      '/api/doctor/settings',
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      },
      true
    ),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) =>
    request<{ message: string }>(
      '/api/doctor/change-password',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      true
    ),

  exportCsv: async (startDate: string, endDate: string) => {
    const auth = getStoredAuth();
    if (!auth) throw new ApiError(401, 'UNAUTHORIZED', 'Session expired');
    const res = await fetch(
      `${API_BASE}/api/doctor/appointments/export?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
      {
        headers: { Authorization: `Bearer ${auth.token}` }
      }
    );
    if (!res.ok) throw new ApiError(res.status, 'EXPORT_FAILED', 'Failed to export CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sukham-appointments-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
