import { appointments } from '@/types/doctors.ds';
import type { Slot } from '@/services/schedule.service';

/**
 * Appointment time helpers. Everything is shown in the viewer's own time zone
 * (the browser's), using the browser's locale for date and time formats.
 */

const fmt = (iso: string | Date, opts: Intl.DateTimeFormatOptions, timeZone?: string) =>
  new Date(iso).toLocaleString(undefined, { ...opts, ...(timeZone ? { timeZone } : {}) });

/** "Mon 14 Dec" */
export const shortDay = (iso: string | Date, timeZone?: string) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }, timeZone);
/** "Monday, 14 December 2026" */
export const longDay = (iso: string | Date, timeZone?: string) =>
  fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, timeZone);
/** "9:30 AM" (or "09:30" in 24-hour locales) */
export const clock = (iso: string | Date, timeZone?: string) => fmt(iso, { hour: 'numeric', minute: '2-digit' }, timeZone);
/** "Mon 14 Dec, 9:30 – 10:00 AM" */
export const timeRange = (start: string, end?: string, timeZone?: string) =>
  `${shortDay(start, timeZone)}, ${clock(start, timeZone)}${end ? ` – ${clock(end, timeZone)}` : ''}`;

/** Short zone name for the viewer, e.g. "GMT+1" or "BST". */
export const zoneLabel = (timeZone?: string, at: Date = new Date()) => {
  try {
    const part = new Intl.DateTimeFormat(undefined, { timeZone, timeZoneName: 'short' })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName');
    return part?.value ?? timeZone ?? '';
  } catch {
    return timeZone ?? '';
  }
};

/** Local calendar date key, e.g. "2026-12-14", in the viewer's zone. */
export const localDateKey = (iso: string | Date) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export type DayPart = 'Morning' | 'Afternoon' | 'Evening';
export const dayPart = (iso: string): DayPart => {
  const h = new Date(iso).getHours();
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
};

export interface SlotDay {
  key: string;
  date: Date;
  slots: Slot[];
}

/** Slots grouped by the viewer's local day, with every day of the range present (empty days included). */
export const groupSlotsByDay = (slots: Slot[], days: number, from = new Date()): SlotDay[] => {
  const byKey = new Map<string, Slot[]>();
  for (const s of slots) {
    const k = localDateKey(s.start);
    byKey.set(k, [...(byKey.get(k) ?? []), s]);
  }
  const out: SlotDay[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < days; i++) {
    const k = localDateKey(cursor);
    out.push({ key: k, date: new Date(cursor), slots: byKey.get(k) ?? [] });
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
};

/** "in 3 days", "in 2 hours", "in 15 minutes", "now", "2 hours ago" */
export const relativeTime = (iso: string, now = Date.now()) => {
  const diff = new Date(iso).getTime() - now;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (abs < 60_000) return 'now';
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), 'minute');
  if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), 'hour');
  return rtf.format(Math.round(diff / 86_400_000), 'day');
};

/** Rules the server enforces, mirrored for the UI (server is the source of truth). */
export const CHANGE_CUTOFF_HOURS = 24;
export const MAX_RESCHEDULES = 2;

export type AppointmentPhase = 'unscheduled' | 'upcoming' | 'soon' | 'live' | 'past' | 'cancelled' | 'unpaid';

/** Where an appointment is in its life, for labels and which actions to show. */
export const appointmentPhase = (a: Pick<appointments, 'status' | 'isPaid' | 'appointmentStart' | 'appointmentEnd' | 'needsReschedule'>, now = Date.now()): AppointmentPhase => {
  if (a.status === 'cancelled') return 'cancelled';
  if (!a.isPaid) return 'unpaid';
  if (!a.appointmentStart || a.needsReschedule) return 'unscheduled';
  const start = new Date(a.appointmentStart).getTime();
  const end = a.appointmentEnd ? new Date(a.appointmentEnd).getTime() : start + 30 * 60_000;
  if (now >= end) return 'past';
  if (now >= start - 10 * 60_000) return 'live';
  if (start - now <= CHANGE_CUTOFF_HOURS * 3_600_000) return 'soon';
  return 'upcoming';
};

export const canChange = (a: appointments, now = Date.now()) => {
  const phase = appointmentPhase(a, now);
  return {
    phase,
    canReschedule: phase === 'unscheduled' || (phase === 'upcoming' && (a.rescheduleCount ?? 0) < MAX_RESCHEDULES),
    // Cancelling is possible until it starts; the refund depends on how close it is.
    canCancel: phase === 'unscheduled' || phase === 'upcoming' || phase === 'soon',
  };
};

/** The soonest appointment that is still to come (or happening now). */
export const nextAppointment = (list: appointments[] = [], now = Date.now()) =>
  list
    .filter((a) => ['upcoming', 'soon', 'live'].includes(appointmentPhase(a, now)))
    .sort((a, b) => new Date(a.appointmentStart!).getTime() - new Date(b.appointmentStart!).getTime())[0];

/** Upcoming first (soonest first), then unscheduled, then past/cancelled (most recent first). */
export const byAppointmentTime = (a: appointments, b: appointments) => {
  const now = Date.now();
  const rank = (x: appointments) => {
    const p = appointmentPhase(x, now);
    return p === 'live' || p === 'soon' || p === 'upcoming' ? 0 : p === 'unscheduled' ? 1 : 2;
  };
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  const ta = new Date(a.appointmentStart ?? a.createdAt).getTime();
  const tb = new Date(b.appointmentStart ?? b.createdAt).getTime();
  return ra === 0 ? ta - tb : tb - ta;
};
