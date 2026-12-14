'use client';

import { FormEvent, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock3, History, PiggyBank, Plus, RotateCcw, Search, Undo2, X } from 'lucide-react';
import Modal from './Modal';
import { Avatar } from '@/components/dashboard/shared/ui';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { AnimatedGridPattern } from '@/components/ui/magic/AnimatedGridPattern';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import {
  useAddFundEntry,
  useCancelRefund,
  useFundEntries,
  useFundSummary,
  usePricing,
  useRefundableBookings,
  useRefundBooking,
  useRefundList,
  useRefundSummary,
  useRetryRefund,
  useUpdatePricing,
} from '@/Hook/useRefunds';
import {
  money,
  REFUND_REASON_LABEL,
  REFUND_STATUS_LABEL,
  type AdminRefund,
  type FundEntryType,
  type FundSummary,
  type RefundableBooking,
} from '@/services/refund.service';
import { monthLabel, usd } from '@/services/payout.service';
import type { RefundStatus } from '@/types/doctors.ds';
import { handleAxiosError } from '@/utils/axiosError';

const panel = 'rounded-[28px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03),0_8px_24px_rgba(16,24,40,0.04)]';
const secondary =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';
const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-primaryColor focus:ring-4 focus:ring-primaryColor/10';
const shortDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const shortMonth = (period: string) => monthLabel(period).split(' ')[0].slice(0, 3);

const STATUS_LOOK: Record<RefundStatus, string> = {
  pending: 'bg-slate-100 text-slate-700',
  processing: 'bg-sky-50 text-sky-700',
  succeeded: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-red-50 text-red-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

const ENTRY_LABEL: Record<FundEntryType, string> = {
  fee_raised: 'Fee collected',
  fee_returned: 'Fee refunded',
  processor_fee: 'Processor fee covered',
  manual: 'Manual adjustment',
  transfer: 'Transferred out',
};

// ── Cancellation fee account ──────────────────────────────────────────────
const FundCard = ({ f }: { f: FundSummary }) => {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...f.months.map((m) => Math.max(m.inCents, m.outCents)));
  return (
    <BlurFade className='lg:col-span-2'>
      <section className='relative h-full overflow-hidden rounded-[28px] bg-primary-950 text-white'>
        <AnimatedGridPattern maxOpacity={0.1} width={30} height={30} className='stroke-white/[0.06] [mask-image:radial-gradient(480px_circle_at_90%_10%,white,transparent)]' />
        <BorderBeam size={140} duration={10} colorFrom='#a7f3d0' colorTo='#ffffff' />
        <div className='relative grid gap-6 p-6 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'>
          <div>
            <p className='flex items-center gap-2 text-[13px] font-medium text-white/65'>
              <PiggyBank size={15} /> Cancellation fee account
            </p>
            <p className='mt-2 text-[40px] font-semibold leading-none tracking-tight tabular-nums'>
              <NumberTicker value={f.balanceCents / 100} decimalPlaces={2} prefix={f.balanceCents < 0 ? '−$' : '$'} />
            </p>
            <p className='mt-2 text-sm text-white/60'>Balance today, from {f.bookings} paid booking{f.bookings === 1 ? '' : 's'}. Not shared with doctors.</p>
            <dl className='mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm'>
              {[
                ['Total raised', usd(f.raisedCents), 'text-emerald-200'],
                ['Returned with refunds', usd(f.returnedCents), 'text-white/85'],
                ['Covered processor fees', usd(f.processorFeesCents), 'text-white/85'],
                ['Manual & transfers', usd(f.manualCents + f.transferredCents), 'text-white/85'],
              ].map(([k, v, tone]) => (
                <div key={k} className='bg-primary-950/80 px-4 py-3'>
                  <dt className='text-[11px] uppercase tracking-wide text-white/50'>{k}</dt>
                  <dd className={`mt-0.5 font-semibold tabular-nums ${tone}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className='flex flex-col'>
            <div className='flex items-center justify-between text-xs text-white/60'>
              <span>Last 12 months</span>
              <span className='flex items-center gap-3'>
                <span className='flex items-center gap-1.5'><span className='h-2 w-2 rounded-full bg-emerald-300' /> In</span>
                <span className='flex items-center gap-1.5'><span className='h-2 w-2 rounded-full bg-amber-300' /> Out</span>
              </span>
            </div>
            <div className='mt-3 flex min-h-[150px] flex-1 items-end gap-1.5' role='img' aria-label='Money in and out of the cancellation fee account by month'>
              {f.months.map((m, i) => (
                <div key={m.period} className='group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end'>
                  <span className='pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-md bg-white px-2 py-1 text-[11px] font-medium text-headingColor opacity-0 shadow transition-opacity group-hover:opacity-100'>
                    +{usd(m.inCents)} / −{usd(m.outCents)}
                  </span>
                  <div className='flex h-full w-full items-end justify-center gap-0.5'>
                    {[
                      [m.inCents, 'bg-emerald-300'],
                      [m.outCents, 'bg-amber-300'],
                    ].map(([v, c], k) => (
                      <motion.div
                        key={k}
                        className={`w-1/2 max-w-[14px] rounded-t ${c}`}
                        initial={{ height: reduce ? `${Math.max(((v as number) / max) * 100, 2)}%` : 0 }}
                        animate={{ height: `${Math.max(((v as number) / max) * 100, 2)}%` }}
                        transition={{ duration: 0.7, delay: reduce ? 0 : i * 0.035, ease: [0.16, 1, 0.3, 1] }}
                      />
                    ))}
                  </div>
                  <span className='mt-1.5 text-[10px] text-white/45'>{shortMonth(m.period)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </BlurFade>
  );
};

// ── Fee % editor ──────────────────────────────────────────────────────────
const FeeEditor = () => {
  const { data } = usePricing();
  const save = useUpdatePricing();
  const [value, setValue] = useState<string>('');
  const [showHistory, setShowHistory] = useState(false);
  const current = data ? Math.round(data.cancellationFeeRate * 10000) / 100 : null;

  useEffect(() => {
    if (current !== null) setValue(String(current));
  }, [current]);

  const n = Number(value);
  const max = data ? data.maxRate * 100 : 30;
  const valid = value.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= max;
  const changed = valid && current !== null && n !== current;
  const example = valid ? 50 * (1 + n / 100) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!changed) return;
    save.mutate(n, {
      onSuccess: () => toast.success(`Cancellation fee set to ${n}%. New bookings will use it.`),
      onError: (err) => toast.error(handleAxiosError(err)),
    });
  };

  return (
    <BlurFade delay={0.08}>
      <MagicCard className='h-full rounded-[28px]'>
        <form onSubmit={submit} className='flex h-full flex-col p-6'>
          <p className='text-[13px] font-medium text-slate-500'>Cancellation fee</p>
          <div className='mt-2 flex items-end gap-2'>
            <div className='relative w-28'>
              <input
                aria-label='Cancellation fee percent'
                inputMode='decimal'
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/[^0-9.]/g, ''))}
                className={`${inputCls} pr-8 text-2xl font-semibold tabular-nums text-headingColor`}
              />
              <span className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-lg font-semibold text-slate-400'>%</span>
            </div>
            <ShimmerButton type='submit' disabled={!changed || save.isPending}>
              {save.isPending ? 'Saving…' : 'Save'}
            </ShimmerButton>
          </div>
          {!valid && value !== '' && <p className='mt-2 text-xs text-red-600'>Enter 0–{max}%.</p>}
          <p className='mt-3 text-sm leading-6 text-slate-500'>
            Added to each doctor’s price and kept in the cancellation fee account.
            {example !== null && (
              <>
                {' '}A $50 doctor shows patients <span className='font-semibold text-headingColor'>{money(example)}</span>.
              </>
            )}
          </p>
          <p className='mt-1 text-xs text-slate-400'>
            Default {data ? data.defaultRate * 100 : 10}%. Changes apply to new bookings only.
          </p>
          {data && data.history.length > 0 && (
            <div className='mt-auto pt-4'>
              <button type='button' onClick={() => setShowHistory((v) => !v)} className='inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primaryColor'>
                <History size={13} /> {showHistory ? 'Hide' : 'Show'} changes ({data.history.length})
              </button>
              <AnimatePresence initial={false}>
                {showHistory && (
                  <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className='mt-2 space-y-1.5 overflow-hidden text-xs'>
                    {data.history.map((h, i) => (
                      <li key={i} className='flex justify-between gap-2 text-slate-600'>
                        <span className='tabular-nums'>
                          {Math.round(h.from * 10000) / 100}% → <span className='font-semibold text-headingColor'>{Math.round(h.to * 10000) / 100}%</span>
                        </span>
                        <span className='truncate text-slate-400'>
                          {h.by?.name ?? 'Admin'} · {shortDate(h.at)}
                        </span>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          )}
        </form>
      </MagicCard>
    </BlurFade>
  );
};

// ── Refund status tiles ──────────────────────────────────────────────────
const Tiles = ({ status, onPick }: { status: string; onPick: (s: string) => void }) => {
  const { data } = useRefundSummary();
  const tiles: { key: RefundStatus; icon: typeof Clock3; tone: string }[] = [
    { key: 'failed', icon: AlertTriangle, tone: 'text-red-600 bg-red-50' },
    { key: 'processing', icon: Clock3, tone: 'text-sky-600 bg-sky-50' },
    { key: 'succeeded', icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
    { key: 'cancelled', icon: X, tone: 'text-slate-500 bg-slate-100' },
  ];
  return (
    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
      {tiles.map((t, i) => {
        const v = data?.byStatus[t.key];
        const active = status === t.key;
        return (
          <BlurFade key={t.key} delay={0.05 * i}>
            <button
              type='button'
              onClick={() => onPick(active ? '' : t.key)}
              aria-pressed={active}
              className={`relative w-full cursor-pointer overflow-hidden rounded-2xl bg-white p-4 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 transition hover:-translate-y-0.5 ${active ? 'ring-2 ring-primaryColor' : 'ring-slate-100'}`}
            >
              {t.key === 'failed' && (v?.count ?? 0) > 0 && <BorderBeam size={50} duration={5} colorFrom='#ef4444' colorTo='#fca5a5' />}
              <span className={`grid h-8 w-8 place-items-center rounded-lg ${t.tone}`}>
                <t.icon size={16} />
              </span>
              <p className='mt-3 text-2xl font-semibold tabular-nums text-headingColor'>{v?.count ?? 0}</p>
              <p className='text-xs text-slate-500'>
                {REFUND_STATUS_LABEL[t.key]} · {usd(v?.usdCents ?? 0)}
              </p>
            </button>
          </BlurFade>
        );
      })}
    </div>
  );
};

// ── Refunds table ────────────────────────────────────────────────────────
const RefundsTable = ({ status, onStatus }: { status: string; onStatus: (s: string) => void }) => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useRefundList(status, page);
  const retry = useRetryRefund();
  const [givingUp, setGivingUp] = useState<AdminRefund | null>(null);

  useEffect(() => setPage(1), [status]);

  return (
    <section className={`${panel} overflow-hidden`}>
      <div className='flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6'>
        <div>
          <h2 className='text-base font-semibold text-headingColor'>Refunds</h2>
          <p className='text-sm text-slate-500'>Every refund sent back to a patient, newest first.</p>
        </div>
        <select value={status} onChange={(e) => onStatus(e.target.value)} className='rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700'>
          <option value=''>All statuses</option>
          {(Object.keys(REFUND_STATUS_LABEL) as RefundStatus[]).map((s) => (
            <option key={s} value={s}>
              {REFUND_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      {isLoading ? (
        <div className='m-5 h-40 animate-pulse rounded-2xl bg-slate-100' />
      ) : !data?.items.length ? (
        <p className='px-6 pb-8 pt-4 text-sm text-slate-500'>No refunds {status ? `marked “${REFUND_STATUS_LABEL[status as RefundStatus]}”` : 'yet'}.</p>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[820px] text-sm'>
            <thead>
              <tr className='border-y border-slate-100 bg-slate-50/60 text-left text-xs font-medium uppercase tracking-wide text-slate-500'>
                <th className='px-5 py-2.5 sm:px-6'>Patient</th>
                <th className='px-3 py-2.5'>Why</th>
                <th className='px-3 py-2.5 text-right'>Amount</th>
                <th className='px-3 py-2.5'>Status</th>
                <th className='px-3 py-2.5'>Date</th>
                <th className='px-5 py-2.5 text-right sm:px-6'> </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r, i) => (
                <BlurFade key={r._id} as='tr' delay={0.03 * i} className='border-b border-slate-50 last:border-0 hover:bg-primary-50/30'>
                  <td className='px-5 py-3 sm:px-6'>
                    <span className='flex items-center gap-2.5'>
                      <Avatar src={r.user?.photo?.imageUrl} name={r.user?.name ?? 'Patient'} size={30} />
                      <span className='min-w-0'>
                        <span className='block truncate font-medium text-headingColor'>{r.user?.name ?? 'Patient'}</span>
                        <span className='block truncate text-xs text-slate-400'>with Dr. {r.doctor?.name ?? '—'}</span>
                      </span>
                    </span>
                  </td>
                  <td className='px-3 py-3 text-slate-600'>
                    {REFUND_REASON_LABEL[r.reason]}
                    {r.note && <span className='block max-w-[220px] truncate text-xs text-slate-400' title={r.note}>“{r.note}”</span>}
                  </td>
                  <td className='px-3 py-3 text-right tabular-nums'>
                    <span className='font-semibold text-headingColor'>{money(r.amount, r.currency)}</span>
                    <span className='block text-xs text-slate-400'>{r.percent}%{r.currency !== 'USD' ? ` · ${usd(r.usdCents)}` : ''}</span>
                  </td>
                  <td className='px-3 py-3'>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_LOOK[r.status]}`}>{REFUND_STATUS_LABEL[r.status]}</span>
                    {r.status === 'failed' && r.lastError && (
                      <span className='mt-1 block max-w-[220px] truncate text-xs text-red-500' title={r.lastError}>
                        {r.lastError}
                      </span>
                    )}
                    {r.status === 'failed' ? (
                      <span className='block text-[11px] text-slate-400'>
                        {r.attempts} attempt{r.attempts === 1 ? '' : 's'} ·{' '}
                        {r.nextAttemptAt ? `next try ${new Date(r.nextAttemptAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : 'no more automatic tries'}
                      </span>
                    ) : (
                      r.attempts > 1 && <span className='block text-[11px] text-slate-400'>{r.attempts} attempts</span>
                    )}
                  </td>
                  <td className='whitespace-nowrap px-3 py-3 text-slate-500'>{shortDate(r.succeededAt ?? r.createdAt)}</td>
                  <td className='px-5 py-3 text-right sm:px-6'>
                    {r.status === 'failed' && (
                      <span className='inline-flex gap-1.5 whitespace-nowrap'>
                        <button
                          type='button'
                          className={secondary}
                          disabled={retry.isPending}
                          onClick={() =>
                            retry.mutate(r._id, {
                              onSuccess: (x) => toast.success(x.status === 'succeeded' || x.status === 'processing' ? 'Refund sent' : 'Tried again'),
                              onError: (e) => toast.error(handleAxiosError(e)),
                            })
                          }
                        >
                          <RotateCcw size={14} /> Retry
                        </button>
                        <button type='button' className={`${secondary} text-slate-500`} onClick={() => setGivingUp(r)}>
                          Stop
                        </button>
                      </span>
                    )}
                  </td>
                </BlurFade>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className='flex items-center justify-between border-t border-slate-50 px-6 py-3 text-sm text-slate-500'>
          <span>
            Page {data.page} of {data.pages}
          </span>
          <span className='flex gap-2'>
            <button type='button' className={secondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button type='button' className={secondary} disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </span>
        </div>
      )}
      {givingUp && <GiveUpModal refund={givingUp} onClose={() => setGivingUp(null)} />}
    </section>
  );
};

const GiveUpModal = ({ refund, onClose }: { refund: AdminRefund; onClose: () => void }) => {
  const [note, setNote] = useState('');
  const [settled, setSettled] = useState<boolean | null>(null);
  const cancel = useCancelRefund();
  const amount = money(refund.amount, refund.currency);
  const who = refund.user?.name ?? 'the patient';
  const choices = [
    {
      value: true,
      title: 'Refunded another way',
      text: `You paid ${who} back yourself (e.g. bank transfer). It counts as refunded; the doctor’s and CareConnect’s shares stay reduced.`,
    },
    {
      value: false,
      title: 'Not owed any more',
      text: `${who} shouldn’t get this money back after all. It’s cancelled and the shares go back to what they were.`,
    },
  ];
  return (
    <Modal
      title='Stop trying this refund?'
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondary} onClick={onClose}>
            Keep trying
          </button>
          <button
            type='button'
            disabled={settled === null || note.trim().length < 3 || cancel.isPending}
            onClick={() =>
              cancel.mutate(
                { id: refund._id, note: note.trim(), settled: settled === true },
                {
                  onSuccess: () => (toast.success(settled ? 'Marked as refunded' : 'Refund cancelled'), onClose()),
                  onError: (e) => toast.error(handleAxiosError(e)),
                }
              )
            }
            className='cursor-pointer rounded-full bg-headingColor px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {cancel.isPending ? 'Saving…' : settled === false ? 'Cancel refund' : 'Mark as refunded'}
          </button>
        </>
      }
    >
      <p className='text-sm text-slate-600'>
        We won’t send {amount} to {who} through {refund.provider === 'flw' ? 'Flutterwave' : 'Stripe'} any more. What happened?
      </p>
      <div role='radiogroup' aria-label='What happened' className='mt-3 space-y-2'>
        {choices.map((c) => (
          <button
            key={String(c.value)}
            type='button'
            role='radio'
            aria-checked={settled === c.value}
            onClick={() => setSettled(c.value)}
            className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition ${settled === c.value ? 'border-primaryColor bg-primary-50/50 ring-4 ring-primaryColor/10' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <span className='block text-sm font-semibold text-headingColor'>{c.title}</span>
            <span className='mt-0.5 block text-xs leading-5 text-slate-500'>{c.text}</span>
          </button>
        ))}
      </div>
      <label className='mt-4 block text-sm font-medium text-headingColor'>
        Note (saved with the refund)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={300}
          className={`${inputCls} mt-1.5`}
          placeholder={settled === false ? 'e.g. The patient attended after all' : 'e.g. Bank transfer on 14 Dec, ref 12345'}
        />
      </label>
    </Modal>
  );
};

// ── Issue a refund ───────────────────────────────────────────────────────
const IssueRefundModal = ({ onClose }: { onClose: () => void }) => {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [picked, setPicked] = useState<RefundableBooking | null>(null);
  const [percent, setPercent] = useState(100);
  const [note, setNote] = useState('');
  const { data: results, isFetching } = useRefundableBookings(debounced);
  const issue = useRefundBooking();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const left = picked ? 100 - picked.refundedPercent : 100;
  const pct = Math.min(percent, left);
  const amount = picked ? Math.round(picked.paidAmount * pct) / 100 : 0;

  const submit = () => {
    if (!picked) return;
    issue.mutate(
      { bookingId: picked._id, percent: pct, note: note.trim() },
      {
        onSuccess: () => {
          toast.success(`Refund of ${money(amount, picked.currency)} started`);
          onClose();
        },
        onError: (e) => toast.error(handleAxiosError(e)),
      }
    );
  };

  return (
    <Modal
      title='Issue a refund'
      onClose={onClose}
      footer={
        picked && (
          <>
            <button type='button' className={secondary} onClick={() => setPicked(null)}>
              Back
            </button>
            <ShimmerButton type='button' disabled={issue.isPending || pct <= 0 || note.trim().length < 3} onClick={submit}>
              {issue.isPending ? 'Sending…' : `Refund ${money(amount, picked.currency)}`}
            </ShimmerButton>
          </>
        )
      }
    >
      <AnimatePresence mode='wait' initial={false}>
        {!picked ? (
          <motion.div key='find' initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
            <label className='relative block'>
              <Search size={16} className='absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400' />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder='Patient, doctor, email or booking ref' className={`${inputCls} pl-10`} />
            </label>
            <ul className='mt-3 max-h-72 space-y-1.5 overflow-y-auto'>
              {debounced.length >= 2 && !isFetching && !results?.length && <li className='py-6 text-center text-sm text-slate-500'>No paid bookings match.</li>}
              {results?.map((b) => (
                <li key={b._id}>
                  <button
                    type='button'
                    disabled={b.refundedPercent >= 100}
                    onClick={() => {
                      setPicked(b);
                      setPercent(100 - b.refundedPercent);
                    }}
                    className='flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5 text-left text-sm hover:border-primaryColor/40 hover:bg-primary-50/40 disabled:cursor-not-allowed disabled:opacity-50'
                  >
                    <span className='min-w-0'>
                      <span className='block truncate font-medium text-headingColor'>
                        {b.patient?.name ?? 'Patient'} <span className='font-normal text-slate-400'>· #{b.ref}</span>
                      </span>
                      <span className='block truncate text-xs text-slate-500'>
                        Dr. {b.doctor?.name ?? '—'} · {shortDate(b.appointmentStart)} · {b.status}
                      </span>
                    </span>
                    <span className='shrink-0 text-right'>
                      <span className='block font-semibold tabular-nums text-headingColor'>{money(b.paidAmount, b.currency)}</span>
                      {b.refundedPercent > 0 && <span className='block text-xs text-amber-600'>{b.refundedPercent}% refunded</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        ) : (
          <motion.div key='amount' initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
            <div className='rounded-2xl bg-slate-50 p-4 text-sm'>
              <p className='font-semibold text-headingColor'>
                {picked.patient?.name} · #{picked.ref}
              </p>
              <p className='text-slate-500'>
                Paid {money(picked.paidAmount, picked.currency)}
                {picked.refundedPercent > 0 ? `, ${picked.refundedPercent}% already refunded` : ''}
              </p>
            </div>
            <div className='mt-5 flex items-baseline justify-between'>
              <span className='text-sm font-medium text-headingColor'>Refund</span>
              <span className='text-2xl font-semibold tabular-nums text-primaryColor'>
                {pct}% · {money(amount, picked.currency)}
              </span>
            </div>
            <input type='range' min={1} max={left} value={pct} onChange={(e) => setPercent(Number(e.target.value))} className='mt-2 w-full accent-primaryColor' aria-label='Refund percent' />
            <div className='mt-2 flex flex-wrap gap-1.5'>
              {[25, 50, 100].filter((p) => p <= left).concat(left < 100 ? [left] : []).filter((v, i, a) => a.indexOf(v) === i).map((p) => (
                <button key={p} type='button' onClick={() => setPercent(p)} className={`${secondary} !py-1 text-xs ${pct === p ? '!border-primaryColor !text-primaryColor' : ''}`}>
                  {p}%
                </button>
              ))}
            </div>
            <p className='mt-3 text-xs text-slate-500'>Comes off the doctor’s and CareConnect’s shares (or the doctor’s next payout if they were already paid). The cancellation fee is kept unless it’s a full refund.</p>
            <label className='mt-4 block text-sm font-medium text-headingColor'>
              Reason (saved with the refund)
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className={`${inputCls} mt-1.5`} placeholder='e.g. The video call failed' />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
};

// ── Fund ledger ──────────────────────────────────────────────────────────
const FundLedger = () => {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const { data } = useFundEntries(type, page);
  const [adding, setAdding] = useState(false);

  useEffect(() => setPage(1), [type]);

  return (
    <section className={`${panel} overflow-hidden`}>
      <div className='flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6'>
        <div>
          <h2 className='text-base font-semibold text-headingColor'>Cancellation fee ledger</h2>
          <p className='text-sm text-slate-500'>Every movement in and out of the account.</p>
        </div>
        <div className='flex gap-2'>
          <select value={type} onChange={(e) => setType(e.target.value)} className='rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700'>
            <option value=''>All entries</option>
            {(Object.keys(ENTRY_LABEL) as FundEntryType[]).map((t) => (
              <option key={t} value={t}>
                {ENTRY_LABEL[t]}
              </option>
            ))}
          </select>
          <button type='button' className={secondary} onClick={() => setAdding(true)}>
            <Plus size={14} /> Entry
          </button>
        </div>
      </div>
      {!data?.items.length ? (
        <p className='px-6 pb-8 pt-4 text-sm text-slate-500'>No entries yet.</p>
      ) : (
        <ul className='divide-y divide-slate-50'>
          {data.items.map((e, i) => (
            <BlurFade key={e._id} as='li' delay={0.025 * i} className='flex items-center gap-3 px-5 py-3 sm:px-6'>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${e.amountCents >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {e.amountCents >= 0 ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block text-sm font-medium text-headingColor'>{ENTRY_LABEL[e.type]}</span>
                <span className='block truncate text-xs text-slate-500'>
                  {e.booking ? `${e.booking.user?.name ?? 'Patient'} with Dr. ${e.booking.doctor?.name ?? '—'}` : e.note ?? ''}
                  {e.booking && e.note ? ` · ${e.note}` : ''}
                  {e.createdBy?.name ? ` · by ${e.createdBy.name}` : ''}
                </span>
              </span>
              <span className='text-right'>
                <span className={`block text-sm font-semibold tabular-nums ${e.amountCents >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {e.amountCents >= 0 ? '+' : ''}
                  {usd(e.amountCents)}
                </span>
                <span className='block text-[11px] text-slate-400'>{shortDate(e.createdAt)}</span>
              </span>
            </BlurFade>
          ))}
        </ul>
      )}
      {data && data.pages > 1 && (
        <div className='flex items-center justify-between border-t border-slate-50 px-6 py-3 text-sm text-slate-500'>
          <span>
            Page {data.page} of {data.pages}
          </span>
          <span className='flex gap-2'>
            <button type='button' className={secondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button type='button' className={secondary} disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </span>
        </div>
      )}
      {adding && <FundEntryModal onClose={() => setAdding(false)} />}
    </section>
  );
};

const FundEntryModal = ({ onClose }: { onClose: () => void }) => {
  const [type, setType] = useState<'manual' | 'transfer'>('transfer');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const add = useAddFundEntry();
  const n = Number(amount);
  const valid = amount !== '' && Number.isFinite(n) && n !== 0 && note.trim().length >= 3 && (type === 'manual' || n > 0);

  return (
    <Modal
      title='Add a ledger entry'
      onClose={onClose}
      footer={
        <>
          <button type='button' className={secondary} onClick={onClose}>
            Cancel
          </button>
          <ShimmerButton
            type='button'
            disabled={!valid || add.isPending}
            onClick={() =>
              add.mutate(
                { type, amountUsd: n, note: note.trim() },
                { onSuccess: () => (toast.success('Entry added'), onClose()), onError: (e) => toast.error(handleAxiosError(e)) }
              )
            }
          >
            {add.isPending ? 'Saving…' : 'Add entry'}
          </ShimmerButton>
        </>
      }
    >
      <div className='grid grid-cols-2 gap-2'>
        {(
          [
            ['transfer', 'Transfer out', 'Money moved out of the account'],
            ['manual', 'Adjustment', 'Correct the balance, up or down'],
          ] as const
        ).map(([k, label, hint]) => (
          <button
            key={k}
            type='button'
            onClick={() => setType(k)}
            className={`cursor-pointer rounded-2xl border p-3 text-left text-sm transition ${type === k ? 'border-primaryColor bg-primary-50/50' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <span className='block font-semibold text-headingColor'>{label}</span>
            <span className='block text-xs text-slate-500'>{hint}</span>
          </button>
        ))}
      </div>
      <label className='mt-4 block text-sm font-medium text-headingColor'>
        Amount (USD){type === 'manual' ? ', negative to take away' : ''}
        <input inputMode='decimal' value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.-]/g, ''))} className={`${inputCls} mt-1.5`} placeholder='0.00' />
      </label>
      <label className='mt-3 block text-sm font-medium text-headingColor'>
        Note
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className={`${inputCls} mt-1.5`} placeholder='What is this for?' />
      </label>
    </Modal>
  );
};

// ── Page ─────────────────────────────────────────────────────────────────
const AdminRefunds = () => {
  const { data: fund, isLoading } = useFundSummary();
  const { data: summary } = useRefundSummary();
  const [status, setStatus] = useState('');
  const [issuing, setIssuing] = useState(false);

  return (
    <div className='space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-2xl font-semibold text-headingColor sm:text-[28px]'>Refunds & cancellation fees</h1>
          <p className='mt-1 text-sm text-slate-500'>Refunds to patients, the cancellation fee account, and the fee patients pay.</p>
        </div>
        <ShimmerButton type='button' onClick={() => setIssuing(true)}>
          <Undo2 size={16} /> Issue refund
        </ShimmerButton>
      </header>

      {summary && summary.needsAttention > 0 && (
        <button
          type='button'
          onClick={() => setStatus('failed')}
          className='flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-left text-sm text-red-800'
        >
          <AlertTriangle size={18} className='shrink-0' />
          <span>
            <span className='font-semibold'>
              {summary.needsAttention} refund{summary.needsAttention === 1 ? '' : 's'} failed.
            </span>{' '}
            The payment provider refused them. We retry automatically up to 5 times; you can retry now, or stop one if it was settled another way.
          </span>
        </button>
      )}

      <div className='grid gap-4 lg:grid-cols-3'>
        {isLoading || !fund ? <div className='h-72 animate-pulse rounded-[28px] bg-slate-100 lg:col-span-2' /> : <FundCard f={fund} />}
        <FeeEditor />
      </div>

      <Tiles status={status} onPick={setStatus} />
      <RefundsTable status={status} onStatus={setStatus} />
      <FundLedger />

      {issuing && <IssueRefundModal onClose={() => setIssuing(false)} />}
    </div>
  );
};

export default AdminRefunds;
