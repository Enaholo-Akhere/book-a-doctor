'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Copy, MailPlus, Trash2 } from 'lucide-react';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { useCampaigns, useCreateCampaign, useDeleteCampaign, useDuplicateCampaign } from '@/Hook/useMarketing';
import type { Campaign, CampaignStatus } from '@/services/marketing.service';
import { handleAxiosError } from '@/utils/axiosError';
import { CampaignBadge, MarketingFrame, Pager, dateTime, num, panel, pct, rate } from './shared';

const FILTERS: { value: CampaignStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'sending', label: 'Sending' },
  { value: 'sent', label: 'Sent' },
];

const when = (c: Campaign) =>
  c.status === 'sent' ? `Sent ${dateTime(c.sentAt)}` : c.status === 'scheduled' ? `Sends ${dateTime(c.scheduledAt)}` : c.status === 'sending' ? `Started ${dateTime(c.startedAt)}` : `Edited ${dateTime(c.updatedAt)}`;

const Campaigns = () => {
  const router = useRouter();
  const [status, setStatus] = useState<CampaignStatus | ''>('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error } = useCampaigns({ status, page });
  const create = useCreateCampaign();
  const dup = useDuplicateCampaign();
  const del = useDeleteCampaign();

  const fail = (e: unknown) => toast.error(handleAxiosError(e));
  const newCampaign = () =>
    create.mutate(
      { name: `Campaign ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` },
      { onSuccess: (c) => router.push(`/admin/marketing/campaigns/${c._id}`), onError: fail },
    );

  return (
    <MarketingFrame
      title='Campaigns'
      subtitle='Write, test, schedule and measure emails to your subscribers.'
      actions={
        <ShimmerButton onClick={newCampaign} disabled={create.isPending}>
          <MailPlus size={16} /> New campaign
        </ShimmerButton>
      }
    >
      <div className={`${panel} overflow-hidden`}>
        <div role='tablist' aria-label='Filter campaigns' className='flex gap-1 overflow-x-auto border-b border-slate-100 p-3 [scrollbar-width:none]'>
          {FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              type='button'
              role='tab'
              aria-selected={status === f.value}
              onClick={() => {
                setStatus(f.value);
                setPage(1);
              }}
              className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                status === f.value ? 'bg-primary-950 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-headingColor'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className='space-y-2 p-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className='h-16 animate-pulse rounded-2xl bg-slate-100' />
            ))}
          </div>
        ) : isError ? (
          <p className='p-8 text-center text-red-700'>{handleAxiosError(error)}</p>
        ) : !data?.items.length ? (
          <div className='flex flex-col items-center gap-3 px-4 py-16 text-center text-slate-500'>
            <MailPlus className='text-primaryColor' />
            {status ? 'No campaigns here.' : 'No campaigns yet. Create one to email your game players.'}
          </div>
        ) : (
          <ul className='divide-y divide-slate-100'>
            {data.items.map((c, i) => (
              <BlurFade key={c._id} as='li' delay={i * 0.03}>
                <div className='flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 hover:bg-slate-50/60'>
                  <Link href={`/admin/marketing/campaigns/${c._id}`} className='min-w-[220px] flex-1'>
                    <span className='flex items-center gap-2'>
                      <span className='truncate font-semibold text-headingColor'>{c.name}</span>
                      <CampaignBadge status={c.status} />
                    </span>
                    <span className='mt-0.5 block truncate text-sm text-slate-500'>{c.subject || 'No subject yet'}</span>
                    <span className='mt-0.5 block text-xs text-slate-400'>{when(c)}</span>
                  </Link>
                  <dl className='grid grid-cols-3 gap-6 text-right text-sm'>
                    <div>
                      <dt className='text-xs text-slate-400'>Sent</dt>
                      <dd className='font-semibold tabular-nums text-headingColor'>{c.stats.sent ? num(c.stats.sent) : '–'}</dd>
                    </div>
                    <div>
                      <dt className='text-xs text-slate-400'>Opened</dt>
                      <dd className='font-semibold tabular-nums text-headingColor'>{c.stats.sent ? pct(rate(c.stats.opened, c.stats.sent)) : '–'}</dd>
                    </div>
                    <div>
                      <dt className='text-xs text-slate-400'>Clicked</dt>
                      <dd className='font-semibold tabular-nums text-headingColor'>{c.stats.sent ? pct(rate(c.stats.clicked, c.stats.sent)) : '–'}</dd>
                    </div>
                  </dl>
                  <div className='flex gap-1'>
                    <button
                      type='button'
                      aria-label={`Duplicate ${c.name}`}
                      title='Duplicate'
                      className='cursor-pointer rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-headingColor'
                      onClick={() => dup.mutate(c._id, { onSuccess: (n) => router.push(`/admin/marketing/campaigns/${n._id}`), onError: fail })}
                    >
                      <Copy size={16} />
                    </button>
                    {(c.status === 'draft' || c.status === 'cancelled') && (
                      <button
                        type='button'
                        aria-label={`Delete ${c.name}`}
                        title='Delete'
                        className='cursor-pointer rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-700'
                        onClick={() => window.confirm(`Delete "${c.name}"?`) && del.mutate(c._id, { onSuccess: () => toast.success('Deleted'), onError: fail })}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </BlurFade>
            ))}
          </ul>
        )}
        {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      </div>
    </MarketingFrame>
  );
};

export default Campaigns;
