'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowUpRight, BarChart3, Download } from 'lucide-react';
import { handleAxiosError } from '@/utils/axiosError';
import { Card, CardHeader } from '../shared/ui';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { useEarningsRange } from '@/Hook/usePayouts';
import { downloadEarningsCsv, usd, type EarningsRange } from '@/services/payout.service';

const shortMonth = (period: string) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
};

const RANGES: { key: EarningsRange; label: string; short: string }[] = [
  { key: 'this_month', label: 'This month', short: 'This month' },
  { key: 'last_month', label: 'Last month', short: 'Last month' },
  { key: '3m', label: 'Last 3 months', short: '3 months' },
  { key: '6m', label: 'Last 6 months', short: '6 months' },
  { key: '12m', label: 'Last 12 months', short: '1 year' },
  { key: 'all', label: 'All time', short: 'All time' },
];

/**
 * What the doctor has earned over a period, by consultation month: a range
 * switch (sliding pill), the total counting up, and bars that grow in.
 */
export default function AccruedEarnings() {
  const [range, setRange] = useState<EarningsRange>('this_month');
  const { data, isLoading, isFetching } = useEarningsRange(range);
  const reduce = useReducedMotion();
  const max = Math.max(1, ...(data?.months ?? []).map((m) => m.earnedCents));
  const label = RANGES.find((r) => r.key === range)!.label;
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadEarningsCsv(range);
    } catch (e) {
      toast.error(handleAxiosError(e));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card className='overflow-hidden'>
      <CardHeader
        icon={<BarChart3 size={18} />}
        title='Accrued earnings'
        description='What you’ve earned, by the month of each consultation.'
        action={
          <div className='flex flex-wrap items-center justify-end gap-x-3 gap-y-1'>
            <Link href='/cancellation-policy?for=doctors' className='inline-flex items-center gap-1 text-xs font-semibold text-primaryColor hover:underline'>
              How you’re paid <ArrowUpRight size={13} />
            </Link>
            <button
              type='button'
              onClick={download}
              disabled={downloading}
              className='inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-primaryColor/40 hover:text-primaryColor disabled:cursor-wait disabled:opacity-60'
            >
              <Download size={13} /> {downloading ? 'Preparing…' : 'Download CSV'}
            </button>
          </div>
        }
      />

      <div className='px-5 pb-5 sm:px-6'>
        <div role='tablist' aria-label='Period' className='-mx-1 flex gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 [scrollbar-width:none]'>
          {RANGES.map((r) => (
            <button
              key={r.key}
              role='tab'
              type='button'
              aria-selected={range === r.key}
              onClick={() => setRange(r.key)}
              className={`relative shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${range === r.key ? 'text-headingColor' : 'text-slate-500 hover:text-headingColor'}`}
            >
              {range === r.key && <motion.span layoutId='earnings-range' className='absolute inset-0 rounded-lg bg-white shadow-sm' transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className='relative whitespace-nowrap'>{r.short}</span>
            </button>
          ))}
        </div>

        {isLoading || !data ? (
          <div className='mt-5 h-48 animate-pulse rounded-2xl bg-slate-100' />
        ) : (
          <div className={`mt-5 grid gap-6 lg:grid-cols-[minmax(0,240px)_1fr] ${isFetching ? 'opacity-70' : ''} transition-opacity`}>
            <div>
              <p className='text-xs text-slate-500'>{label}</p>
              <p className='mt-1 text-4xl font-semibold tabular-nums tracking-tight text-headingColor'>
                <NumberTicker key={range} value={data.earnedCents / 100} decimalPlaces={2} prefix='$' />
              </p>
              <p className='mt-1 text-xs text-slate-500'>
                {data.consultations} consultation{data.consultations === 1 ? '' : 's'}
              </p>
              <dl className='mt-4 space-y-1.5 text-sm'>
                {[
                  ['Your prices', usd(data.grossCents)],
                  ['Payment processing', `−${usd(data.processorFeeCents)}`],
                  ['CareConnect commission', `−${usd(data.commissionCents)}`],
                ].map(([k, v]) => (
                  <div key={k} className='flex justify-between gap-3'>
                    <dt className='text-slate-500'>{k}</dt>
                    <dd className='tabular-nums text-slate-700'>{v}</dd>
                  </div>
                ))}
                <div className='flex justify-between gap-3 border-t border-slate-100 pt-1.5'>
                  <dt className='font-medium text-headingColor'>Still to be paid</dt>
                  <dd className='font-semibold tabular-nums text-primaryColor'>{usd(Math.max(data.outstandingCents, 0))}</dd>
                </div>
              </dl>
            </div>

            <div className='flex min-h-[180px] items-end gap-1.5 sm:gap-2' aria-label={`Earnings by month, ${label}`} role='img'>
              {data.months.map((m, i) => {
                const h = m.earnedCents > 0 ? Math.max((m.earnedCents / max) * 100, 4) : 2;
                return (
                  <div key={`${range}-${m.period}`} className='group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end'>
                    <span className='pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-md bg-headingColor px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow transition-opacity group-hover:opacity-100'>
                      {usd(m.earnedCents)} · {m.consultations}
                    </span>
                    <motion.div
                      className={`w-full max-w-[44px] rounded-t-lg ${m.earnedCents > 0 ? 'bg-gradient-to-t from-primary-600 to-primary-300' : 'bg-slate-200'}`}
                      initial={{ height: reduce ? `${h}%` : 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ duration: 0.7, delay: reduce ? 0 : i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <span className='mt-1.5 truncate text-[10px] text-slate-500'>{shortMonth(m.period)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
