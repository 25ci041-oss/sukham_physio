export type Language = 'en' | 'ta';

export type AppointmentStatus = 'BOOKED' | 'DONE' | 'CANCELLED' | 'NO_SHOW';
export type BookingSource = 'ONLINE' | 'PHONE';
export type TreatmentStatus = 'GENERAL' | 'IN_REHAB' | 'COMPLETED';

export interface ClinicPublicInfo {
  clinicName: string;
  address: string;
  phone: string;
  mapsLink: string;
  morningStart: string | null;
  morningEnd: string | null;
  eveningStart: string | null;
  eveningEnd: string | null;
  sundayMorningStart: string | null;
  sundayMorningEnd: string | null;
  blockMinutes: number;
  offDays: string[];
}

export interface SlotItem {
  startTime: string;
  endTime: string;
  session: 'MORNING' | 'EVENING';
  available: boolean;
  reason: 'AVAILABLE' | 'BOOKED' | 'BLOCKED' | 'PAST' | 'INSUFFICIENT_TIME';
}

export interface DaySlotsResponse {
  date: string;
  durationMinutes: number;
  offDay: boolean;
  morningSlots: SlotItem[];
  eveningSlots: SlotItem[];
}

export interface PublicAppointment {
  id: number;
  patientName: string;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  problemArea: string;
  description: string;
  status: AppointmentStatus;
  source: BookingSource;
}

export interface PublicLookupResponse {
  foundPatient: boolean;
  patientName: string | null;
  appointments: PublicAppointment[];
}

export interface DoctorAppointment {
  id: number;
  patientId: number;
  patientName: string;
  phone: string;
  patientTreatmentStatus: TreatmentStatus;
  patientRehabDays: number;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  problemArea: string;
  description: string;
  status: AppointmentStatus;
  source: BookingSource;
  doctorNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  date: string;
  totalAppointments: number;
  bookedCount: number;
  doneCount: number;
  cancelledCount: number;
  noShowCount: number;
  freeSlotsLeft: number;
}

export interface PatientSummary {
  id: number;
  name: string;
  phone: string;
  totalVisits: number;
  treatmentStatus: TreatmentStatus;
  rehabStartDate: string | null;
  rehabCompletedDate: string | null;
  rehabPlan: string | null;
  latestCause: string | null;
  rehabDays: number;
  createdAt: string;
}

export interface PatientHistory {
  patient: PatientSummary;
  appointments: DoctorAppointment[];
}

export interface BlockedTime {
  id: number;
  date: string;
  fromTime: string;
  toTime: string;
  reason: string;
}

export interface ClinicSettings {
  morningStart: string | null;
  morningEnd: string | null;
  eveningStart: string | null;
  eveningEnd: string | null;
  sundayMorningStart: string | null;
  sundayMorningEnd: string | null;
  blockMinutes: number;
  offDays: string[];
  clinicName: string;
  address: string;
  phone: string;
  mapsLink: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  name: string;
  email: string;
  role: string;
}
