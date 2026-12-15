import { api } from '@/library/api/axios';

type Envelope<T> = { status: boolean; data: T };

/** Must match the backend's CONTACT_TOPICS. */
export const CONTACT_TOPICS = [
  { value: 'booking', label: 'Bookings & appointments' },
  { value: 'payment', label: 'Payments & refunds' },
  { value: 'technical', label: 'Technical problem' },
  { value: 'account', label: 'My account' },
  { value: 'doctors', label: 'Joining as a doctor' },
  { value: 'feedback', label: 'Feedback & ideas' },
  { value: 'other', label: 'Something else' },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]['value'];
export type ContactStatus = 'new' | 'open' | 'resolved';

export const topicLabel = (t: string) => CONTACT_TOPICS.find((x) => x.value === t)?.label ?? t;

export interface ContactPayload {
  name: string;
  email: string;
  topic: ContactTopic;
  bookingRef?: string;
  message: string;
  /** Hidden from people; bots fill it in. */
  website?: string;
}

export const sendContactMessage = async (body: ContactPayload) =>
  (await api.post<Envelope<{ ref: string; replyWithin: string }>>('/contact', body)).data.data;

// ── Admin inbox ─────────────────────────────────────────────────────────

export interface ContactMessage {
  _id: string;
  ref: string;
  name: string;
  email: string;
  topic: ContactTopic;
  bookingRef?: string;
  message: string;
  status: ContactStatus;
  note?: string;
  notified: boolean;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface ContactList {
  items: ContactMessage[];
  total: number;
  page: number;
  pages: number;
  counts: Record<ContactStatus, number>;
}

export const getContactMessages = async (params: { status?: ContactStatus | ''; q?: string; page?: number }) =>
  (await api.get<Envelope<ContactList>>('/admin/contact-messages', { params: { ...params, status: params.status || undefined, q: params.q || undefined } })).data.data;

export const updateContactMessage = async ({ id, ...body }: { id: string; status?: ContactStatus; note?: string }) =>
  (await api.patch<Envelope<ContactMessage>>(`/admin/contact-messages/${id}`, body)).data.data;
