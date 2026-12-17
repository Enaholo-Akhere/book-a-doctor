import { api } from '@/library/api/axios';

/** Admin review of reported CareConnect – Say It conversations. */
export type ReportAction = 'dismiss' | 'remove' | 'ban';

export interface SayItReport {
  id: string;
  owner: { handle: string; name: string; email: string } | null;
  reason?: string;
  reportedAt?: string;
  reviewedAt?: string;
  reviewAction?: ReportAction;
  /** Only admins ever see these; they're cleared 90 days after the message. */
  sender: { ip: string | null; location: { country?: string; region?: string; city?: string } | null };
  messages: { id: string; from: 'sender' | 'owner'; text: string; at: string }[];
}

export interface ReportPage {
  reports: SayItReport[];
  total: number;
  page: number;
  pages: number;
}

export const getSayItReports = (p: { page?: number; reviewed?: boolean }) =>
  api
    .get<{ data: ReportPage }>('/admin/sayit/reports', { params: { page: p.page, reviewed: p.reviewed ? 'true' : undefined } })
    .then((r) => r.data.data);

export const actOnSayItReport = ({ id, action }: { id: string; action: ReportAction }) =>
  api.post(`/admin/sayit/reports/${id}`, { action }).then(() => undefined);

/** Say It Plus passes and chat unlocks paid through Flutterwave. */
export interface SayItPayment {
  id: string;
  product: 'plus7' | 'plus30' | 'unlock';
  label: string;
  amount: number;
  currency: string;
  /** "@handle" for Plus; unlocks are bought by anonymous senders. */
  buyer: string;
  /** Approximate state and country, e.g. "Lagos, Nigeria"; null for payments from before this was recorded. */
  area: string | null;
  /** Flutterwave's fee on it; estimated for payments from before fees were recorded. */
  fee: number;
  feeEstimated: boolean;
  /** Amount after the fee. */
  net: number;
  paidAt: string;
}

export interface PaymentPage {
  payments: SayItPayment[];
  totals: {
    revenue: number;
    currency: string;
    byProduct: { product: string; label: string; count: number; amount: number }[];
    activePlus: number;
  };
  total: number;
  page: number;
  pages: number;
}

export const getSayItPayments = (page: number) =>
  api.get<{ data: PaymentPage }>('/admin/sayit/payments', { params: { page } }).then((r) => r.data.data);

export type SayItProductId = 'plus7' | 'plus30' | 'unlock';
export type ProductSums = Record<SayItProductId, { count: number; amount: number }>;

/** Say It money, gross (before Flutterwave's fees), in naira; months in Nigerian time. */
export interface SayItAnalytics {
  currency: string;
  products: { id: SayItProductId; label: string; price: number }[];
  gross: { lifetime: number; thisMonth: number; lastMonthSoFar: number; changeVsLastMonth: number | null; sixMonths: number };
  /** After Flutterwave's fees. */
  net: { lifetime: number; thisMonth: number; sixMonths: number };
  fees: {
    lifetime: number;
    thisMonth: number;
    sixMonths: number;
    /** Share of gross that went to fees, lifetime; null with no sales. */
    rate: number | null;
    /** Payments from before fees were recorded, whose fee is estimated at `estimateRate`%. */
    estimatedPayments: number;
    estimateRate: number;
  };
  periods: { thisMonth: ProductSums; sixMonths: ProductSums; lifetime: ProductSums };
  /** Oldest first; "YYYY-MM". */
  monthly: { month: string; gross: number; fees: number; net: number; byProduct: ProductSums }[];
  topAreas: { area: string; count: number; amount: number }[];
  insights: {
    activePlus: number;
    checkoutCompletion: { plus: number | null; unlock: number | null };
    plusBuyers: number;
    repeatPlusBuyers: number;
    repeatRate: number | null;
    plusConversion: number | null;
    receivers: number;
    averagePerPlusBuyer: number;
    thirtyDayShare: number | null;
    chatsAtFreeLimit: number;
    chatsUnlocked: number;
    unlockRate: number | null;
  };
  generatedAt: string;
}

/** A step of the admin growth funnel: how many people got this far. */
export interface FunnelStep {
  key: string;
  label: string;
  n: number;
}
export interface SayItGrowth {
  days: number;
  /** Link shares from inboxes in the window (a person can share many times). */
  shares: number;
  /** Link visits, then the chats started in the window and how far each got. */
  senders: FunnelStep[];
  /** People who made a link in the window and how far each got. */
  owners: FunnelStep[];
}
export const getSayItGrowth = (days: number) =>
  api.get<{ data: SayItGrowth }>('/admin/sayit/growth', { params: { days } }).then((r) => r.data.data);

export const getSayItAnalytics = () => api.get<{ data: SayItAnalytics }>('/admin/sayit/analytics').then((r) => r.data.data);
