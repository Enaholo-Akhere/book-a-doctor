import { api } from '@/library/api/axios';
import type { RefundStatus } from '@/types/doctors.ds';

type Envelope<T> = { status: boolean; data: T };

// ── Policy ──────────────────────────────────────────────────────────────

/** The cancellation policy's numbers, from the server (the policy page, checkout and dashboards all use them). */
export interface CancellationPolicy {
  version: string;
  fullRefundHours: number;
  lateRefundPercent: number;
  rescheduleCutoffHours: number;
  maxReschedules: number;
  refundDays: string;
  updatedAt: string;
}

export const getCancellationPolicy = async () =>
  (await api.get<Envelope<CancellationPolicy>>('/bookings/cancellation-policy')).data.data;

/** How doctors are paid. Only signed-in doctors and admins can load it. */
export interface DoctorPolicy {
  payoutDay: number;
  holdHours: number;
  doctorSharePercent: number;
  commissionPercent: number;
}

export const getDoctorPolicy = async () =>
  (await api.get<Envelope<DoctorPolicy>>('/bookings/cancellation-policy/doctors')).data.data;

/** What cancelling a booking right now would refund (worked out by the server). */
export interface RefundQuote {
  tier: 'full' | 'late' | 'none';
  percent: number;
  canCancel: boolean;
  message: string;
  amount: number;
  paidAmount: number;
  currency: string;
  fullRefundUntil: string | null;
}

export interface BookingPolicy {
  canReschedule: boolean;
  canCancel: boolean;
  reason: string;
  refund: RefundQuote;
}

export const getBookingPolicy = async (bookingId: string) =>
  (await api.get<Envelope<BookingPolicy>>(`/bookings/${bookingId}/policy`)).data.data;

// ── Admin ───────────────────────────────────────────────────────────────

export interface Person {
  _id: string;
  name: string;
  email?: string;
  photo?: { imageUrl?: string };
  specialization?: string;
}

export type RefundReason = 'patient_early' | 'patient_late' | 'doctor_cancelled' | 'unscheduled' | 'admin';

export interface AdminRefund {
  _id: string;
  booking: { _id: string; appointmentStart?: string; cancelledAt?: string; cancelledBy?: string; status: string } | null;
  user: Person | null;
  doctor: Person | null;
  provider: 'stp' | 'flw';
  reason: RefundReason;
  percent: number;
  amount: number;
  currency: string;
  usdCents: number;
  status: RefundStatus;
  attempts: number;
  lastError?: string;
  note?: string;
  nextAttemptAt?: string | null;
  succeededAt?: string;
  createdAt: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface RefundSummary {
  byStatus: Record<RefundStatus, { count: number; usdCents: number }>;
  needsAttention: number;
}

export interface RefundableBooking {
  _id: string;
  ref: string;
  patient: { name: string; email: string } | null;
  doctor: { name: string } | null;
  appointmentStart: string | null;
  status: string;
  paidAmount: number;
  currency: string;
  refundedPercent: number;
}

export type FundEntryType = 'fee_raised' | 'fee_returned' | 'processor_fee' | 'manual' | 'transfer';

export interface FundSummary {
  currency: 'USD';
  balanceCents: number;
  raisedCents: number;
  returnedCents: number;
  processorFeesCents: number;
  manualCents: number;
  transferredCents: number;
  bookings: number;
  months: { period: string; inCents: number; outCents: number }[];
}

export interface FundEntry {
  _id: string;
  type: FundEntryType;
  amountCents: number;
  note?: string;
  createdAt: string;
  booking: { _id: string; appointmentStart?: string; user?: { name: string }; doctor?: { name: string } } | null;
  createdBy?: { name: string } | null;
}

export interface PricingSettings {
  cancellationFeeRate: number;
  defaultRate: number;
  maxRate: number;
  updatedAt: string | null;
  history: { from: number; to: number; at: string; by?: { name?: string; email?: string } | null }[];
}

export const getRefundSummary = async () => (await api.get<Envelope<RefundSummary>>('/admin/refunds/summary')).data.data;
export const listRefunds = async (params: { status?: string; page?: number }) =>
  (await api.get<Envelope<Paged<AdminRefund>>>('/admin/refunds', { params })).data.data;
export const findRefundableBookings = async (q: string) =>
  (await api.get<Envelope<RefundableBooking[]>>('/admin/refunds/bookings', { params: { q } })).data.data;
export const refundBooking = async ({ bookingId, percent, note }: { bookingId: string; percent: number; note: string }) =>
  (await api.post<Envelope<AdminRefund>>(`/admin/refunds/bookings/${bookingId}`, { percent, note })).data.data;
export const retryRefund = async (id: string) => (await api.post<Envelope<AdminRefund>>(`/admin/refunds/${id}/retry`)).data.data;
/** Stop a failed refund: `settled` = the patient was refunded another way; otherwise it is no longer owed. */
export const cancelRefund = async ({ id, note, settled }: { id: string; note: string; settled: boolean }) =>
  (await api.post<Envelope<AdminRefund>>(`/admin/refunds/${id}/cancel`, { note, settled })).data.data;

export const getFundSummary = async () => (await api.get<Envelope<FundSummary>>('/admin/cancellation-fund')).data.data;
export const listFundEntries = async (params: { page?: number; type?: string }) =>
  (await api.get<Envelope<Paged<FundEntry>>>('/admin/cancellation-fund/entries', { params })).data.data;
export const addFundEntry = async (body: { type: 'manual' | 'transfer'; amountUsd: number; note: string }) =>
  (await api.post<Envelope<FundEntry>>('/admin/cancellation-fund/entries', body)).data.data;

export const getPricing = async () => (await api.get<Envelope<PricingSettings>>('/admin/pricing')).data.data;
export const updatePricing = async (cancellationFeePercent: number) =>
  (await api.put<Envelope<PricingSettings>>('/admin/pricing', { cancellationFeePercent })).data.data;

// ── Helpers ─────────────────────────────────────────────────────────────

export const money = (amount: number, currency = 'USD') => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
};

export const REFUND_STATUS_LABEL: Record<RefundStatus, string> = {
  pending: 'Starting',
  processing: 'On its way',
  succeeded: 'Refunded',
  failed: 'Failed',
  cancelled: 'Not refunded',
};

export const REFUND_REASON_LABEL: Record<RefundReason, string> = {
  patient_early: 'Patient cancelled in time',
  patient_late: 'Patient cancelled late',
  doctor_cancelled: 'Doctor cancelled',
  unscheduled: 'Cancelled before a time was set',
  admin: 'Issued by admin',
};
