export const CLINIC_TIMEZONE = 'Asia/Kolkata';

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

export function getTodayIst(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function addDays(isoDate: string, offset: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

export function getDayOfWeekKey(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAYS[dt.getUTCDay()];
}

export function formatTime12h(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDateDisplay(isoDate: string, locale: 'en' | 'ta' = 'en'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
  return new Intl.DateTimeFormat(locale === 'ta' ? 'ta-IN' : 'en-IN', {
    timeZone: CLINIC_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(dt);
}

export function formatDateParts(isoDate: string, locale: 'en' | 'ta' = 'en') {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
  const langTag = locale === 'ta' ? 'ta-IN' : 'en-IN';
  const weekday = new Intl.DateTimeFormat(langTag, { timeZone: CLINIC_TIMEZONE, weekday: 'short' }).format(dt);
  const day = new Intl.DateTimeFormat('en-IN', { timeZone: CLINIC_TIMEZONE, day: '2-digit' }).format(dt);
  const month = new Intl.DateTimeFormat(langTag, { timeZone: CLINIC_TIMEZONE, month: 'short' }).format(dt);
  return { weekday, day, month };
}

export function getWeekDates(anchorIsoDate: string): string[] {
  const [y, m, d] = anchorIsoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayIndex = dt.getUTCDay(); // 0=Sun..6=Sat
  const mondayOffset = dayIndex === 0 ? -6 : 1 - dayIndex;
  const monday = addDays(anchorIsoDate, mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  details: string;
  location: string;
}): string {
  const cleanDate = params.date.replace(/-/g, '');
  const cleanStart = params.startTime.slice(0, 5).replace(':', '') + '00';
  const cleanEnd = params.endTime.slice(0, 5).replace(':', '') + '00';
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates: `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`,
    ctz: CLINIC_TIMEZONE,
    details: params.details,
    location: params.location
  });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function normalizePhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  if (digits.length > 10 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}
