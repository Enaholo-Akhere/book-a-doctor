'use client';
import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Badge, type Tone } from '@/components/dashboard/shared/ui';
import type { CampaignStatus, SubscriberStatus } from '@/services/marketing.service';

export const panel = 'rounded-[28px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03),0_8px_24px_rgba(16,24,40,0.04)]';
export const pill =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';
export const darkPill =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-900 disabled:cursor-not-allowed disabled:opacity-60';
export const input =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] text-headingColor placeholder:text-slate-400 outline-none transition focus:border-primaryColor focus:ring-4 focus:ring-primaryColor/10';

export const num = (n: number) => n.toLocaleString();
export const pct = (r: number | null | undefined) => (r === null || r === undefined ? '–' : `${(r * 100).toFixed(r >= 0.1 ? 0 : 1)}%`);
export const rate = (part: number, whole: number) => (whole ? part / whole : null);
export const date = (d?: string) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
export const dateTime = (d?: string) =>
  d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '–';

const SUB_STATUS: Record<SubscriberStatus, { label: string; tone: Tone }> = {
  subscribed: { label: 'Subscribed', tone: 'emerald' },
  pending: { label: 'Awaiting verification', tone: 'amber' },
  unsubscribed: { label: 'Unsubscribed', tone: 'gray' },
  bounced: { label: 'Bounced', tone: 'red' },
  complained: { label: 'Marked as spam', tone: 'red' },
};
export const SubscriberBadge = ({ status }: { status: SubscriberStatus }) => <Badge tone={SUB_STATUS[status].tone}>{SUB_STATUS[status].label}</Badge>;
export const subscriberStatusLabel = (s: SubscriberStatus) => SUB_STATUS[s].label;

const CAMP_STATUS: Record<CampaignStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'gray' },
  scheduled: { label: 'Scheduled', tone: 'violet' },
  sending: { label: 'Sending', tone: 'amber' },
  sent: { label: 'Sent', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'red' },
};
export const CampaignBadge = ({ status }: { status: CampaignStatus }) => (
  <Badge tone={CAMP_STATUS[status].tone}>
    {status === 'sending' && <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500' aria-hidden />}
    {CAMP_STATUS[status].label}
  </Badge>
);

export const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className='mb-4 flex items-center justify-between gap-3'>
    <h2 className='text-lg font-semibold tracking-tight text-headingColor'>{children}</h2>
    {action}
  </div>
);

const TABS = [
  { href: '/admin/marketing', label: 'Overview' },
  { href: '/admin/marketing/subscribers', label: 'Subscribers' },
  { href: '/admin/marketing/campaigns', label: 'Campaigns' },
];

/** Page frame: title, the Overview / Subscribers / Campaigns tabs, and page actions. */
export const MarketingFrame = ({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) => {
  const pathname = usePathname() ?? '';
  const current = (href: string) => (href === '/admin/marketing' ? pathname === href : pathname.startsWith(href));
  return (
    <div className='mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8'>
      <header className='mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div>
          <p className='text-sm font-medium text-primaryColor'>Email marketing</p>
          <h1 className='text-[28px] font-semibold tracking-tight text-headingColor'>{title}</h1>
          {subtitle && <p className='mt-1 text-sm text-slate-500'>{subtitle}</p>}
        </div>
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>
      </header>
      <nav aria-label='Email marketing' className='mb-6 flex w-fit gap-1 rounded-full bg-white p-1 shadow-sm'>
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={current(t.href) ? 'page' : undefined}
            className={`relative rounded-full px-4 py-1.5 text-sm font-semibold transition ${current(t.href) ? 'text-white' : 'text-slate-600 hover:text-headingColor'}`}
          >
            {current(t.href) && (
              <motion.span layoutId='marketing-tab' className='absolute inset-0 rounded-full bg-primary-950' transition={{ type: 'spring', stiffness: 400, damping: 34 }} />
            )}
            <span className='relative'>{t.label}</span>
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
};

export const Pager = ({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) =>
  pages > 1 ? (
    <div className='flex items-center justify-end gap-2 p-4 text-sm text-slate-500'>
      <span>
        Page {page} of {pages}
      </span>
      <button type='button' className={pill} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <button type='button' className={pill} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </div>
  ) : null;

/** A slim progress bar with its numbers written out. */
export const Progress = ({ value, max, label }: { value: number; max: number; label: string }) => {
  const p = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className='mb-1.5 flex justify-between text-xs text-slate-600'>
        <span>{label}</span>
        <span className='tabular-nums'>
          {num(value)} / {num(max)}
        </span>
      </div>
      <div className='h-2 overflow-hidden rounded-full bg-slate-100' role='progressbar' aria-valuenow={value} aria-valuemax={max} aria-label={label}>
        <motion.div className='h-full rounded-full bg-primaryColor' initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      </div>
    </div>
  );
};
