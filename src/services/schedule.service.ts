import { api } from '@/library/api/axios';
import type { AppointmentRefund, appointments } from '@/types/doctors.ds';

export interface Slot {
  start: string;
  end: string;
}

export interface Availability {
  timezone: string;
  timezoneConfirmed: boolean;
  slotMinutes: number;
  minNoticeMinutes: number;
  horizonDays: number;
  changeCutoffHours: number;
  slots: Slot[];
}

export interface ChangePolicy {
  canReschedule: boolean;
  canCancel: boolean;
  reason: string;
}

/** The viewer's IANA zone, e.g. "Europe/London". */
export const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

export const getAvailability = async (doctorId: string) => {
  const { data } = await api.get(`/bookings/availability/${doctorId}`);
  return data.data as Availability;
};

export const getChangePolicy = async (bookingId: string) => {
  const { data } = await api.get(`/bookings/${bookingId}/policy`);
  return data.data as ChangePolicy;
};

export const rescheduleAppointment = async ({ bookingId, start }: { bookingId: string; start: string }) => {
  const { data } = await api.patch(`/bookings/${bookingId}/reschedule`, { start, timezone: browserTimeZone() });
  return data as { message: string; data: appointments };
};

export const cancelAppointment = async ({ bookingId, reason }: { bookingId: string; reason?: string }) => {
  const { data } = await api.patch(`/bookings/${bookingId}/cancel`, { reason });
  return data as { message: string; data: appointments; refund: AppointmentRefund | null };
};

/** Downloads the .ics through the authenticated API (a plain link can't send the token). */
export const downloadCalendarFile = async (bookingId: string) => {
  const res = await api.get(`/bookings/${bookingId}/calendar`, { responseType: 'blob' });
  const url = URL.createObjectURL(new Blob([res.data], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `careconnect-appointment-${bookingId.slice(-6)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const getGoogleCalendarUrl = async (bookingId: string) => {
  const { data } = await api.get(`/bookings/${bookingId}/calendar`, { params: { format: 'json' } });
  return data.data.googleUrl as string;
};
