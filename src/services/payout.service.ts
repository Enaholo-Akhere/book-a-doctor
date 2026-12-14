import { api } from '@/library/api/axios';

/** Amounts from the API are integer US cents. */

export interface PayoutAccount {
  country?: string;
  currency?: string;
  bankName?: string;
  accountName?: string;
  accountLast4?: string;
  routingCode?: string;
  updatedAt?: string;
}

export interface PayoutAccountInput {
  country: string;
  currency: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingCode?: string;
}

export interface EarningsSummary {
  currency: 'USD';
  commissionRate: number;
  holdHours: number;
  payoutDay: number;
  nextPayoutDate: string;
  upcomingCents: number;
  nextPayoutCents: number;
  laterCents: number;
  onStatementCents: number;
  paidCents: number;
  lifetimeGrossCents: number;
  /** Payment processors' fees, taken off before the split. */
  lifetimeProcessorFeeCents: number;
  lifetimeCommissionCents: number;
  consultations: number;
  lastPayout: { amountCents: number; paidAt: string; period: string } | null;
}

export type EarningStatus = 'pending' | 'in_payout' | 'paid' | 'void';

export interface Earning {
  _id: string;
  type: 'booking' | 'adjustment';
  grossCents: number;
  processorFeeCents?: number;
  commissionRate: number;
  commissionCents: number;
  amountCents: number;
  status: EarningStatus;
  availableAt: string | null;
  appointmentStart: string | null;
  note?: string;
  createdAt: string;
  booking?: { _id: string; appointmentStart?: string; status?: string; cancelledBy?: string; refund?: { status: string; percent: number }; user?: { _id: string; name: string; photo?: { imageUrl?: string } } } | null;
  payout?: { _id: string; period: string; status: 'due' | 'paid'; paidAt?: string } | null;
}

export interface EarningsPage {
  items: Earning[];
  total: number;
  page: number;
  pages: number;
}

export interface Payout {
  _id: string;
  period: string;
  cutoff: string;
  amountCents: number;
  grossCents: number;
  processorFeeCents?: number;
  commissionCents: number;
  earningCount: number;
  status: 'due' | 'paid';
  paidAt?: string;
  reference?: string;
  accountSnapshot?: PayoutAccount;
  createdAt: string;
}

export interface AdminPayoutRow extends Omit<Payout, 'doctor'> {
  doctor: { _id: string; name: string; email: string; photo?: { imageUrl?: string }; specialization?: string; deleted?: boolean };
  account: PayoutAccount | null;
}

export interface AdminPayoutDetail extends AdminPayoutRow {
  earnings: Earning[];
}

export interface AdminPayoutSummary {
  currency: 'USD';
  commissionRate: number;
  payoutDay: number;
  holdHours: number;
  nextPayoutDate: string;
  currentPeriod: string;
  currentCutoff: string;
  grossCents: number;
  processorFeeCents?: number;
  commissionCents: number;
  owedPendingCents: number;
  owedOnStatementCents: number;
  paidCents: number;
  dueCount: number;
  dueCents: number;
  periods: string[];
  lastCycle: { period: string; ranAt: string; statementCount: number; totalCents: number } | null;
}

type Envelope<T> = { status: boolean; data: T };

// ── Doctor ──
export type EarningsRange = 'this_month' | 'last_month' | '3m' | '6m' | '12m' | 'all';

export interface EarningsForRange {
  range: EarningsRange;
  from: string | null;
  to: string;
  earnedCents: number;
  grossCents: number;
  processorFeeCents: number;
  commissionCents: number;
  consultations: number;
  paidCents: number;
  outstandingCents: number;
  months: { period: string; earnedCents: number; consultations: number }[];
}

export const getEarningsRange = async (range: EarningsRange) =>
  (await api.get<Envelope<EarningsForRange>>('/doctors/me/earnings/range', { params: { range } })).data.data;

export const acknowledgePolicy = async (version: string) => (await api.put<Envelope<{ version: string }>>('/doctors/me/policy-ack', { version })).data.data;

export const getEarningsSummary = async () => (await api.get<Envelope<EarningsSummary>>('/doctors/me/earnings/summary')).data.data;
export const getEarnings = async (page = 1) => (await api.get<Envelope<EarningsPage>>('/doctors/me/earnings', { params: { page } })).data.data;
export const getMyPayouts = async () => (await api.get<Envelope<Payout[]>>('/doctors/me/payouts')).data.data;
export const getMyPayoutAccount = async () =>
  (await api.get<Envelope<{ account: PayoutAccount | null; canSave: boolean }>>('/doctors/me/payout-account')).data.data;
export const saveMyPayoutAccount = async (body: PayoutAccountInput) =>
  (await api.put<Envelope<{ account: PayoutAccount }>>('/doctors/me/payout-account', body)).data.data;

// ── Admin ──
export const getAdminPayoutSummary = async () => (await api.get<Envelope<AdminPayoutSummary>>('/admin/payouts/summary')).data.data;
export const getAdminPayouts = async (params: { period?: string; status?: string }) =>
  (await api.get<Envelope<AdminPayoutRow[]>>('/admin/payouts', { params })).data.data;
export const getAdminPayout = async (id: string) => (await api.get<Envelope<AdminPayoutDetail>>(`/admin/payouts/${id}`)).data.data;
export const revealPayoutAccount = async (id: string) =>
  (await api.post<Envelope<PayoutAccount & { accountNumber: string }>>(`/admin/payouts/${id}/reveal-account`)).data.data;
export const markPayoutPaid = async ({ id, reference }: { id: string; reference: string }) =>
  (await api.patch<Envelope<Payout>>(`/admin/payouts/${id}/paid`, { reference })).data.data;
export const runPayoutCycle = async () =>
  (await api.post<Envelope<{ period: string; ran: boolean; statementCount?: number; totalCents?: number }>>('/admin/payouts/run-cycle')).data.data;
/** The CSV comes through the authenticated API, then is saved from a blob. */
export const downloadPayoutsCsv = async (period: string) => {
  const res = await api.get(`/admin/payouts/export.csv`, { params: { period }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `careconnect-payouts-${period}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** The doctor's earnings for a period, as a CSV file download. */
export const downloadEarningsCsv = async (range: EarningsRange) => {
  const res = await api.get('/doctors/me/earnings/export.csv', { params: { range }, responseType: 'blob' });
  const url = URL.createObjectURL(res.data as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `careconnect-earnings-${range}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ── Formatting ──
export const usd = (cents: number) =>
  `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const monthLabel = (period: string) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

export const payoutDateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 1 → "1st", 20 → "20th", 22 → "22nd". */
export const ordinal = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};
