import { api } from '@/library/api/axios';

type Envelope<T> = { status: boolean; data: T };
const data = <T,>(p: Promise<{ data: Envelope<T> }>) => p.then((r) => r.data.data);

export type SubscriberStatus = 'pending' | 'subscribed' | 'unsubscribed' | 'bounced' | 'complained';
export type SubscriberSource = 'game' | 'say-it' | 'signup' | 'import' | 'manual';
export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled';

export const SOURCE_LABEL: Record<SubscriberSource, string> = {
  game: 'Healthy Plate game',
  'say-it': 'Say It',
  signup: 'Website sign-up',
  import: 'Import',
  manual: 'Added by admin',
};

export interface Subscriber {
  _id: string;
  email: string;
  name: string;
  status: SubscriberStatus;
  source: SubscriberSource;
  sourceDetail?: string;
  tags: string[];
  consent?: { at?: string; method?: string; text?: string; ip?: string };
  /** Estimated from the sign-up IP address. */
  location?: { country?: string; region?: string; city?: string };
  /** Under 18 until this date: never sent campaigns before then. */
  minorUntil?: string;
  subscribedAt?: string;
  unsubscribedAt?: string;
  unsubscribeReason?: string;
  lastEmailedAt?: string;
  lastOpenedAt?: string;
  stats?: { sent: number; opened: number; clicked: number };
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export type SubscriberFilter = { status?: SubscriberStatus | ''; source?: SubscriberSource | ''; tag?: string; q?: string };
const params = (f: SubscriberFilter & { page?: number }) => ({
  status: f.status || undefined,
  source: f.source || undefined,
  tag: f.tag || undefined,
  q: f.q || undefined,
  page: f.page,
});

export interface MarketingStats {
  subscribers: {
    total: number;
    subscribed: number;
    pending: number;
    unsubscribed: number;
    bounced: number;
    new30: number;
    newPrev30: number;
    unsubscribed30: number;
  };
  bySource: Partial<Record<SubscriberSource, number>>;
  growth: { date: string; current: number; previous: number }[];
  campaigns: { count: number; sent: number; openRate: number | null; clickRate: number | null; unsubscribeRate: number | null };
  sending: { sentLast24h: number; dailyCap: number; postalAddressSet: boolean };
}

export const getMarketingStats = () => data<MarketingStats>(api.get('/admin/marketing/stats'));
export const getTags = () => data<{ tag: string; count: number }[]>(api.get('/admin/marketing/tags'));

export const getSubscribers = (f: SubscriberFilter & { page?: number }) =>
  data<Page<Subscriber> & { counts: Partial<Record<SubscriberStatus, number>> }>(api.get('/admin/marketing/subscribers', { params: params(f) }));

export const addSubscriber = (body: { email: string; name?: string; tags?: string[]; consentConfirmed: true }) =>
  data<Subscriber>(api.post('/admin/marketing/subscribers', body));

export const importSubscribers = (body: { rows: { email: string; name?: string; tags?: string[] }[]; tags?: string[]; fileName?: string; consentConfirmed: true }) =>
  data<{ added: number; updated: number; invalid: number; duplicatesInFile: number }>(api.post('/admin/marketing/subscribers/import', body));

export const updateSubscriber = ({ id, ...body }: { id: string; name?: string; tags?: string[]; status?: 'subscribed' | 'unsubscribed' }) =>
  data<Subscriber>(api.patch(`/admin/marketing/subscribers/${id}`, body));

export const deleteSubscriber = (id: string) => data<{ deleted: number }>(api.delete(`/admin/marketing/subscribers/${id}`));

export const bulkSubscribers = (body: { ids: string[]; action: 'addTag' | 'removeTag' | 'unsubscribe' | 'delete'; tag?: string }) =>
  data<{ updated?: number; deleted?: number }>(api.post('/admin/marketing/subscribers/bulk', body));

const saveBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** The CSV comes through the authenticated API, then is saved from a blob. */
export const downloadSubscribersCsv = async (f: SubscriberFilter) => {
  const res = await api.get('/admin/marketing/subscribers/export.csv', { params: params(f), responseType: 'blob' });
  saveBlob(res.data as Blob, `careconnect-subscribers-${new Date().toISOString().slice(0, 10)}.csv`);
};

// ── Campaigns ──────────────────────────────────────────────────────────

export interface Segment {
  sources: SubscriberSource[];
  tagsAny: string[];
  tagsNone: string[];
  joinedAfter?: string | null;
}

export interface CampaignStats {
  recipients: number;
  sent: number;
  failed: number;
  opened: number;
  clicked: number;
  unsubscribed: number;
}

export interface Campaign {
  _id: string;
  name: string;
  subject: string;
  preheader: string;
  fromName?: string;
  html?: string;
  segment: Segment;
  status: CampaignStatus;
  scheduledAt?: string;
  startedAt?: string;
  sentAt?: string;
  stats: CampaignStats;
  createdAt: string;
  updatedAt: string;
}

export type CampaignDetail = Campaign & { audience: number; queued: number; etaHours: number };

export type CampaignInput = Partial<Pick<Campaign, 'name' | 'subject' | 'preheader' | 'fromName' | 'html'>> & { segment?: Segment };

export const getCampaigns = (p: { status?: CampaignStatus | ''; page?: number }) =>
  data<Page<Campaign>>(api.get('/admin/marketing/campaigns', { params: { status: p.status || undefined, page: p.page } }));
export const getCampaign = (id: string) => data<CampaignDetail>(api.get(`/admin/marketing/campaigns/${id}`));
export const createCampaign = (body: CampaignInput) => data<Campaign>(api.post('/admin/marketing/campaigns', body));
export const updateCampaign = ({ id, ...body }: CampaignInput & { id: string }) => data<CampaignDetail>(api.patch(`/admin/marketing/campaigns/${id}`, body));
export const deleteCampaign = (id: string) => data<{ deleted: boolean }>(api.delete(`/admin/marketing/campaigns/${id}`));
export const duplicateCampaign = (id: string) => data<Campaign>(api.post(`/admin/marketing/campaigns/${id}/duplicate`));
export const previewCampaign = ({ id, ...body }: CampaignInput & { id: string }) =>
  data<{ subject: string; html: string }>(api.post(`/admin/marketing/campaigns/${id}/preview`, body));
export const testCampaign = ({ id, emails }: { id: string; emails: string[] }) => data<{ sent: number }>(api.post(`/admin/marketing/campaigns/${id}/test`, { emails }));
export const scheduleCampaign = ({ id, at }: { id: string; at?: string | null }) =>
  data<CampaignDetail>(api.post(`/admin/marketing/campaigns/${id}/schedule`, { at: at ?? null }));
export const cancelCampaign = (id: string) => data<CampaignDetail>(api.post(`/admin/marketing/campaigns/${id}/cancel`));
export const getAudienceCount = (segment: Segment) => data<{ count: number }>(api.post('/admin/marketing/audience', { segment }));

export type RecipientFilter = '' | 'queued' | 'sent' | 'failed' | 'opened' | 'clicked' | 'unsubscribed';
export interface Recipient {
  _id: string;
  email: string;
  status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped' | 'cancelled';
  sentAt?: string;
  openedAt?: string;
  clickedAt?: string;
  clicks?: number;
  unsubscribedAt?: string;
  error?: string;
}
export const getRecipients = ({ id, filter, q, page }: { id: string; filter?: RecipientFilter; q?: string; page?: number }) =>
  data<Page<Recipient>>(api.get(`/admin/marketing/campaigns/${id}/recipients`, { params: { filter: filter || undefined, q: q || undefined, page } }));

export const downloadCampaignCsv = async (c: Pick<Campaign, '_id' | 'name'>) => {
  const res = await api.get(`/admin/marketing/campaigns/${c._id}/export.csv`, { responseType: 'blob' });
  saveBlob(res.data as Blob, `campaign-${c.name.replace(/[^\w-]+/g, '-').toLowerCase()}.csv`);
};

// ── Public unsubscribe page ────────────────────────────────────────────

export const getUnsubscribeInfo = (token: string) => data<{ email: string; status: SubscriberStatus }>(api.get(`/marketing/unsubscribe/${token}`));
export const unsubscribe = ({ token, reason, c }: { token: string; reason?: string; c?: string }) =>
  data<{ email: string; status: SubscriberStatus }>(api.post(`/marketing/unsubscribe/${token}`, { reason }, { params: { c: c || undefined } }));
export const resubscribe = (token: string) => data<{ email: string; status: SubscriberStatus }>(api.post(`/marketing/resubscribe/${token}`));
