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
