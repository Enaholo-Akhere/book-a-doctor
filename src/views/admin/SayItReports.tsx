'use client';

import { useState } from 'react';
import { useActOnSayItReport, useSayItReports } from '@/Hook/useSayItReports';
import type { ReportAction, SayItReport } from '@/services/sayit.service';
import { Pager, dateTime, panel, pill } from './marketing/shared';

const ACTION_LABEL: Record<ReportAction, string> = { dismiss: 'Dismissed', remove: 'Messages removed', ban: 'Sender banned' };

const place = (r: SayItReport) => [r.sender.location?.city, r.sender.location?.region, r.sender.location?.country].filter(Boolean).join(', ');

/** Conversations recipients reported on Say It: read them, see where the sender wrote from, and act. */
export default function SayItReports() {
  const [reviewed, setReviewed] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useSayItReports({ page, reviewed });

  return (
    <div className='mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:py-8'>
      <header className='mb-6'>
        <h1 className='text-[28px] font-semibold tracking-tight text-headingColor'>Say It reports</h1>
        <p className='mt-1 text-sm text-slate-500'>
          Conversations that recipients reported. The sender was blocked from messaging that person when it was reported. Sender IP addresses and
          locations are visible only here and are cleared 90 days after the message.
        </p>
      </header>

      <div className='mb-4 flex gap-2' role='tablist'>
        {[false, true].map((r) => (
          <button
            key={String(r)}
            type='button'
            role='tab'
            aria-selected={reviewed === r}
            onClick={() => {
              setReviewed(r);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${reviewed === r ? 'bg-primary-950 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            {r ? 'Reviewed' : 'To review'}
            {!r && data && !reviewed ? ` (${data.total})` : ''}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className={`${panel} p-10 text-center text-slate-500`}>Loading reports…</p>
      ) : isError ? (
        <p className={`${panel} p-10 text-center text-red-700`}>Couldn&apos;t load reports. Refresh to try again.</p>
      ) : !data?.reports.length ? (
        <p className={`${panel} p-10 text-center text-slate-500`}>{reviewed ? 'No reviewed reports yet.' : 'Nothing to review. 🎉'}</p>
      ) : (
        <div className='space-y-4'>
          {data.reports.map((r) => (
            <ReportCard key={r.id} r={r} />
          ))}
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
    </div>
  );
}

function ReportCard({ r }: { r: SayItReport }) {
  const act = useActOnSayItReport();
  const [confirm, setConfirm] = useState<ReportAction | null>(null);

  return (
    <article className={`${panel} space-y-4 p-5 sm:p-6`}>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <p className='text-sm text-slate-500'>Reported {dateTime(r.reportedAt)} by</p>
          <p className='font-semibold text-headingColor'>
            {r.owner ? `${r.owner.name} · @${r.owner.handle}` : 'Deleted account'}
            {r.owner && <span className='ml-2 font-normal text-slate-500'>{r.owner.email}</span>}
          </p>
          {r.reason && <p className='mt-1 text-sm text-slate-700'>Reason: “{r.reason}”</p>}
        </div>
        <dl className='rounded-2xl bg-slate-50 px-4 py-3 text-sm'>
          <dt className='text-xs font-semibold uppercase tracking-wide text-slate-400'>Sender</dt>
          <dd className='font-mono text-slate-700'>{r.sender.ip ?? 'IP cleared'}</dd>
          <dd className='text-slate-600'>{place(r) || 'Location unknown'}</dd>
        </dl>
      </div>

      {r.messages.length ? (
        <ol className='space-y-2 rounded-2xl bg-slate-50 p-3'>
          {r.messages.map((m) => (
            <li key={m.id} className={`flex ${m.from === 'owner' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.from === 'owner' ? 'bg-primary-100 text-primary-950' : 'bg-white text-slate-800 ring-1 ring-slate-200'}`}>
                <p className='whitespace-pre-wrap break-words'>{m.text}</p>
                <p className='mt-1 text-[11px] text-slate-500'>
                  {m.from === 'owner' ? 'Recipient' : 'Anonymous sender'} · {dateTime(m.at)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className='rounded-2xl bg-slate-50 p-4 text-sm text-slate-500'>Messages removed.</p>
      )}

      {r.reviewedAt ? (
        <p className='text-sm text-slate-500'>
          {ACTION_LABEL[r.reviewAction ?? 'dismiss']} · {dateTime(r.reviewedAt)}
        </p>
      ) : confirm ? (
        <div className='flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm'>
          <span className='font-semibold text-amber-900'>
            {confirm === 'dismiss' && 'Dismiss this report? The messages stay as they are.'}
            {confirm === 'remove' && 'Delete these messages for good?'}
            {confirm === 'ban' && 'Delete these messages and stop this sender messaging anyone on Say It for 30 days?'}
          </span>
          <button type='button' className={pill} onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button
            type='button'
            disabled={act.isPending}
            onClick={() => act.mutate({ id: r.id, action: confirm }, { onSuccess: () => setConfirm(null) })}
            className='rounded-full bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-60'
          >
            {act.isPending ? 'Working…' : 'Confirm'}
          </button>
          {act.isError && <span className='text-red-700'>That didn&apos;t work. Try again.</span>}
        </div>
      ) : (
        <div className='flex flex-wrap gap-2'>
          <button type='button' className={pill} onClick={() => setConfirm('dismiss')}>
            Dismiss
          </button>
          <button type='button' className={pill} onClick={() => setConfirm('remove')}>
            Remove messages
          </button>
          <button type='button' onClick={() => setConfirm('ban')} className='rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700'>
            Ban sender 30 days
          </button>
        </div>
      )}
    </article>
  );
}
