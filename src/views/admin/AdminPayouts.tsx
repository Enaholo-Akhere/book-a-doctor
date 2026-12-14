'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Banknote, CheckCircle2, Copy, Download, Eye, EyeOff, Landmark, Play, Sparkles } from 'lucide-react';
import Modal from './Modal';
import { Avatar } from '@/components/dashboard/shared/ui';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { CircularProgress } from '@/components/ui/magic/CircularProgress';
import { ShineBorder } from '@/components/ui/magic/ShineBorder';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import { AnimatedGridPattern } from '@/components/ui/magic/AnimatedGridPattern';
import { AnimatedShinyText } from '@/components/ui/magic/AnimatedShinyText';
import { useAdminPayout, useAdminPayouts, useAdminPayoutSummary, useMarkPayoutPaid, useRunPayoutCycle } from '@/Hook/usePayouts';
import {
  AdminPayoutRow,
  AdminPayoutSummary,
  downloadPayoutsCsv,
  monthLabel,
  ordinal,
  PayoutAccount,
  payoutDateLabel,
  revealPayoutAccount,
  usd,
} from '@/services/payout.service';
import { handleAxiosError } from '@/utils/axiosError';

const STATUS_FILTERS = [
  { key: '', label: 'All' },
  { key: 'due', label: 'To pay' },
  { key: 'paid', label: 'Paid' },
] as const;

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const secondary =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
const panel = 'rounded-[28px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03),0_8px_24px_rgba(16,24,40,0.04)]';

// ── Money flow: where every collected dollar went ─────────────────────────
const MoneyFlow = ({ s }: { s: AdminPayoutSummary }) => {
  const reduce = useReducedMotion();
  const pct = Math.round(s.commissionRate * 100);
  const parts = [
    { key: 'commission', label: `CareConnect (${pct}%)`, cents: s.commissionCents, bar: 'bg-primary-800', hint: 'After processor fees' },
    { key: 'processing', label: 'Payment processing', cents: s.processorFeeCents ?? 0, bar: 'bg-slate-400', hint: 'Stripe and Flutterwave' },
    { key: 'paid', label: 'Paid to doctors', cents: s.paidCents, bar: 'bg-emerald-400', hint: 'All time' },
    { key: 'due', label: 'To pay now', cents: s.owedOnStatementCents, bar: 'bg-amber-400', hint: 'On statements' },
    { key: 'later', label: 'Owed later', cents: s.owedPendingCents, bar: 'bg-primary-200', hint: 'Not due yet' },
  ];
  const total = Math.max(1, parts.reduce((a, p) => a + Math.max(0, p.cents), 0));

  return (
    <BlurFade className='lg:col-span-2'>
      <MagicCard className='relative h-full overflow-hidden rounded-[28px]'>
        <div className='p-5 sm:p-6'>
          <p className='text-[13px] font-medium text-slate-500'>Collected from patients</p>
          <p className='mt-1 text-[34px] font-semibold leading-tight tracking-tight text-headingColor sm:text-[40px]'>
            <NumberTicker value={s.grossCents / 100} decimalPlaces={2} prefix='$' />
          </p>
          <p className='text-xs text-slate-400'>Doctors’ prices, less refunds. Cancellation fees are on the Refunds page.</p>

          <div className='mt-5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100' role='img' aria-label='How collected fees are split'>
            {parts.map((p, i) => (
              <motion.span
                key={p.key}
                className={`h-full ${p.bar} ${i > 0 ? 'border-l-2 border-white' : ''}`}
                initial={{ width: reduce ? `${(Math.max(0, p.cents) / total) * 100}%` : 0 }}
                animate={{ width: `${(Math.max(0, p.cents) / total) * 100}%` }}
                transition={{ duration: 0.9, delay: 0.25 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
          </div>

          <dl className='mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 2xl:grid-cols-5'>
            {parts.map((p, i) => (
              <div key={p.key}>
                <dt className='flex items-center gap-2 text-xs font-medium text-slate-500'>
                  <span className={`h-2.5 w-2.5 rounded-full ${p.bar}`} />
                  {p.label}
                </dt>
                <dd className='mt-1 text-lg font-semibold text-headingColor sm:text-xl'>
                  <NumberTicker value={p.cents / 100} decimalPlaces={2} prefix='$' delay={0.1 * i} />
                </dd>
                <p className='truncate text-[11px] text-slate-400'>{p.hint}</p>
              </div>
            ))}
          </dl>
        </div>
      </MagicCard>
    </BlurFade>
  );
};

// ── This month's progress ─────────────────────────────────────────────────
const MonthCard = ({ s, period, rows }: { s: AdminPayoutSummary; period: string | null; rows: AdminPayoutRow[] | undefined }) => {
  const paid = rows?.filter((r) => r.status === 'paid').length ?? 0;
  const count = rows?.length ?? 0;
  return (
    <BlurFade delay={0.08}>
      <section className='relative h-full overflow-hidden rounded-[28px] bg-gradient-to-br from-primary-950 via-primary-800 to-primary-700 p-5 text-white sm:p-6'>
        <AnimatedGridPattern className='text-white stroke-white/[0.06] [mask-image:radial-gradient(300px_circle_at_80%_10%,white,transparent)]' numSquares={8} maxOpacity={0.08} width={28} height={28} />
        <div className='relative flex h-full flex-col'>
          <p className='text-[13px] font-medium text-white/70'>{period ? `${monthLabel(period)} statements` : 'Statements'}</p>
          <div className='mt-4 flex flex-1 items-center gap-5'>
            <CircularProgress
              value={paid}
              max={count || 1}
              primary='#6ee7b7'
              secondary='rgba(255,255,255,0.12)'
              strokeWidth={9}
              className='size-28 shrink-0'
              label={`${paid} of ${count} statements paid`}
            >
              <span className='text-2xl font-semibold tabular-nums'>
                {paid}/{count}
              </span>
              <span className='text-[10px] uppercase tracking-wide text-white/60'>paid</span>
            </CircularProgress>
            <div className='min-w-0 text-sm'>
              {count === 0 ? (
                <p className='text-white/75'>None yet.</p>
              ) : paid === count ? (
                <p className='flex items-center gap-1.5 font-medium text-emerald-200'>
                  <CheckCircle2 size={16} /> All paid
                </p>
              ) : (
                <p className='text-white/85'>
                  <span className='font-semibold text-white'>{count - paid}</span> still to pay
                </p>
              )}
              <p className='mt-2 text-xs leading-5 text-white/60'>Next statements: {payoutDateLabel(s.nextPayoutDate)}</p>
            </div>
          </div>
        </div>
      </section>
    </BlurFade>
  );
};

// ── One statement: details, reveal account, mark paid ──────────────────────
const DrawnCheck = () => (
  <svg viewBox='0 0 52 52' className='h-16 w-16' aria-hidden='true'>
    <motion.circle cx='26' cy='26' r='24' fill='none' stroke='#10b981' strokeWidth='3' initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }} />
    <motion.path
      d='M15 27 l7 7 l15 -16'
      fill='none'
      stroke='#10b981'
      strokeWidth='4'
      strokeLinecap='round'
      strokeLinejoin='round'
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 0.35, delay: 0.45, ease: 'easeOut' }}
    />
  </svg>
);

const PayoutDialog = ({ id, onClose }: { id: string; onClose: () => void }) => {
  const { data: p, isLoading } = useAdminPayout(id);
  const markPaid = useMarkPayoutPaid();
  const [revealed, setRevealed] = useState<(PayoutAccount & { accountNumber: string }) | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [reference, setReference] = useState('');
  const [done, setDone] = useState(false);

  // Don't keep a revealed number around longer than needed.
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(null), 60_000);
    return () => clearTimeout(t);
  }, [revealed]);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onClose, 2200);
    return () => clearTimeout(t);
  }, [done, onClose]);

  const reveal = async () => {
    setRevealing(true);
    try {
      setRevealed(await revealPayoutAccount(id));
    } catch (err) {
      toast.error(handleAxiosError(err));
    } finally {
      setRevealing(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (reference.trim().length < 3) return toast.error('Enter the transfer reference');
    markPaid.mutate(
      { id, reference: reference.trim() },
      {
        onSuccess: () => {
          setRevealed(null);
          setDone(true);
        },
        onError: (err) => toast.error(handleAxiosError(err)),
      }
    );
  };

  return (
    <Modal
      title={p ? `${p.doctor.name} · ${monthLabel(p.period)}` : 'Payout'}
      onClose={onClose}
      footer={
        p?.status === 'due' && !done ? (
          <form onSubmit={submit} className='flex w-full flex-wrap items-center gap-2'>
            <label htmlFor='po-ref' className='sr-only'>
              Transfer reference
            </label>
            <input
              id='po-ref'
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder='Transfer reference'
              maxLength={120}
              className='min-w-0 flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-primaryColor focus:ring-4 focus:ring-primaryColor/10'
            />
            <ShimmerButton type='submit' disabled={markPaid.isPending || !p.account} className='!py-2'>
              <CheckCircle2 size={16} /> {markPaid.isPending ? 'Saving…' : 'Mark as paid'}
            </ShimmerButton>
          </form>
        ) : undefined
      }
    >
      <AnimatePresence mode='wait' initial={false}>
        {done && p ? (
          <motion.div
            key='done'
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className='flex flex-col items-center py-8 text-center'
            role='status'
          >
            <DrawnCheck />
            <p className='mt-4 text-lg font-semibold text-headingColor'>{usd(p.amountCents)} marked as paid</p>
            <p className='mt-1 text-sm text-slate-500'>{p.doctor.name} has been emailed.</p>
          </motion.div>
        ) : isLoading || !p ? (
          <motion.div key='loading' exit={{ opacity: 0 }} className='h-48 animate-pulse rounded-2xl bg-slate-100' />
        ) : (
          <motion.div key='detail' exit={{ opacity: 0, scale: 0.98 }} className='space-y-4'>
            <BlurFade>
              <div className='relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-50 to-white p-4 ring-1 ring-primary-100'>
                <p className='text-xs font-medium uppercase tracking-wide text-primary-900/70'>{p.status === 'paid' ? 'Paid' : 'Amount to pay'}</p>
                <p className='mt-1 text-3xl font-semibold text-headingColor'>
                  <NumberTicker value={p.amountCents / 100} decimalPlaces={2} prefix='$' />
                </p>
                <p className='mt-1 text-xs text-slate-500'>
                  {p.earningCount} consultation{p.earningCount === 1 ? '' : 's'} · fees {usd(p.grossCents)}{p.processorFeeCents ? ` · processing ${usd(p.processorFeeCents)}` : ''} · commission {usd(p.commissionCents)}
                </p>
                {p.status === 'paid' && (
                  <p className='mt-2 text-sm text-emerald-700'>
                    Paid {p.paidAt ? shortDate(p.paidAt) : ''} · ref {p.reference}
                  </p>
                )}
              </div>
            </BlurFade>

            <BlurFade delay={0.06}>
              <div className='rounded-2xl border border-slate-100 p-4'>
                <p className='mb-2 flex items-center gap-2 text-sm font-semibold text-headingColor'>
                  <Landmark size={16} className='text-primaryColor' /> Pay to
                </p>
                {p.account ? (
                  <dl className='grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm'>
                    <dt className='text-slate-500'>Bank</dt>
                    <dd className='font-medium text-headingColor'>{p.account.bankName}</dd>
                    <dt className='text-slate-500'>Name</dt>
                    <dd className='font-medium text-headingColor'>{p.account.accountName}</dd>
                    <dt className='text-slate-500'>Account</dt>
                    <dd className='flex items-center gap-2 font-medium tabular-nums text-headingColor'>
                      <AnimatePresence mode='wait' initial={false}>
                        <motion.span
                          key={revealed ? 'full' : 'masked'}
                          initial={{ opacity: 0, filter: 'blur(6px)' }}
                          animate={{ opacity: 1, filter: 'blur(0px)' }}
                          exit={{ opacity: 0, filter: 'blur(6px)' }}
                          transition={{ duration: 0.2 }}
                          className='font-mono tracking-wider'
                        >
                          {revealed ? revealed.accountNumber : `••••${p.account.accountLast4}`}
                        </motion.span>
                      </AnimatePresence>
                      {revealed ? (
                        <>
                          <button
                            type='button'
                            aria-label='Copy account number'
                            className='cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-headingColor'
                            onClick={() => navigator.clipboard?.writeText(revealed.accountNumber).then(() => toast.success('Copied'))}
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            type='button'
                            aria-label='Hide account number'
                            className='cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-headingColor'
                            onClick={() => setRevealed(null)}
                          >
                            <EyeOff size={14} />
                          </button>
                        </>
                      ) : (
                        p.status === 'due' && (
                          <button
                            type='button'
                            onClick={reveal}
                            disabled={revealing}
                            className='inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primaryColor hover:underline'
                          >
                            <Eye size={13} /> {revealing ? 'Showing…' : 'Show'}
                          </button>
                        )
                      )}
                    </dd>
                    {p.account.routingCode && (
                      <>
                        <dt className='text-slate-500'>Routing / SWIFT</dt>
                        <dd className='font-medium text-headingColor'>{p.account.routingCode}</dd>
                      </>
                    )}
                    <dt className='text-slate-500'>Country</dt>
                    <dd className='font-medium text-headingColor'>
                      {p.account.country} · {p.account.currency}
                    </dd>
                  </dl>
                ) : (
                  <p className='text-sm text-red-600'>This doctor hasn’t added payout details yet. They’ve been emailed; pay once they add them.</p>
                )}
                {revealed && <p className='mt-2 text-xs text-slate-400'>Showing the full number is logged. It hides again after a minute.</p>}
              </div>
            </BlurFade>

            <BlurFade delay={0.12}>
              <p className='mb-2 text-sm font-semibold text-headingColor'>Included consultations</p>
              <ul className='max-h-56 divide-y divide-slate-50 overflow-y-auto rounded-2xl border border-slate-100'>
                {p.earnings.map((e, i) => (
                  <BlurFade key={e._id} as='li' delay={0.15 + i * 0.04} direction='left' className='flex items-center justify-between gap-3 px-4 py-2.5 text-sm'>
                    <span className='min-w-0'>
                      <span className='block truncate text-headingColor'>{e.type === 'adjustment' ? e.note ?? 'Adjustment' : e.booking?.user?.name ?? 'Patient'}</span>
                      {e.appointmentStart && <span className='block text-xs text-slate-400'>{shortDate(e.appointmentStart)}</span>}
                    </span>
                    <span className={`shrink-0 font-medium tabular-nums ${e.amountCents < 0 ? 'text-red-600' : 'text-headingColor'}`}>{usd(e.amountCents)}</span>
                  </BlurFade>
                ))}
              </ul>
            </BlurFade>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────
const AdminPayouts = () => {
  const { data: s, isLoading, isError, error } = useAdminPayoutSummary();
  const [period, setPeriod] = useState<string | null>(null);
  const [status, setStatus] = useState<'' | 'due' | 'paid'>('');
  const [openId, setOpenId] = useState<string | null>(null);
  const runCycle = useRunPayoutCycle();

  const periods = s?.periods ?? [];
  const activePeriod = period ?? periods[0] ?? null;
  const { data: monthRows } = useAdminPayouts({ period: activePeriod ?? undefined }, Boolean(activePeriod));
  const { data: rows, isLoading: loadingRows } = useAdminPayouts({ period: activePeriod ?? undefined, status: status || undefined }, Boolean(activePeriod));
  const missing = useMemo(() => (monthRows ?? []).filter((r) => r.status === 'due' && !r.account).length, [monthRows]);

  const pastPayoutDay = s ? new Date() >= new Date(s.currentCutoff) : false;
  const cycleDone = s?.lastCycle?.period === s?.currentPeriod;

  if (isLoading)
    return (
      <div className='mx-auto max-w-[1440px] px-4 py-8 sm:px-6' aria-busy='true'>
        <div className='grid gap-5 lg:grid-cols-3'>
          <div className='h-64 animate-pulse rounded-[28px] bg-slate-100 lg:col-span-2' />
          <div className='h-64 animate-pulse rounded-[28px] bg-slate-100' />
        </div>
      </div>
    );
  if (isError || !s) return <p className='m-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700'>{handleAxiosError(error)}</p>;

  const pct = Math.round(s.commissionRate * 100);

  const exportCsv = async () => {
    if (!activePeriod) return;
    try {
      await downloadPayoutsCsv(activePeriod);
    } catch (err) {
      toast.error(handleAxiosError(err));
    }
  };

  return (
    <div className='mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8'>
      <BlurFade>
        <header className='mb-6 flex flex-wrap items-end justify-between gap-4'>
          <div className='flex items-start gap-3'>
            <span className='flex h-11 w-11 items-center justify-center rounded-2xl bg-primaryColor/10 text-primaryColor'>
              <Banknote size={22} />
            </span>
            <div>
              <p className='inline-flex items-center gap-1.5 text-xs font-medium'>
                <Sparkles size={12} className='text-primaryColor' />
                <AnimatedShinyText>
                  Doctors keep {100 - pct}% · paid on the {ordinal(s.payoutDay)}
                </AnimatedShinyText>
              </p>
              <h1 className='text-[28px] font-semibold tracking-tight text-headingColor'>Payouts</h1>
              <p className='mt-1 text-sm text-slate-500'>Statements are made on the {ordinal(s.payoutDay)} of each month. Pay each one and mark it paid.</p>
            </div>
          </div>
          <div className='flex flex-wrap gap-2'>
            {pastPayoutDay && !cycleDone && (
              <ShimmerButton
                type='button'
                disabled={runCycle.isPending}
                onClick={() =>
                  runCycle.mutate(undefined, {
                    onSuccess: (r) => toast.success(r.ran ? `${r.statementCount ?? 0} statement(s) made for ${monthLabel(r.period)}` : 'Statements already made'),
                    onError: (err) => toast.error(handleAxiosError(err)),
                  })
                }
              >
                <Play size={15} /> {runCycle.isPending ? 'Making statements…' : `Make ${monthLabel(s.currentPeriod)} statements`}
              </ShimmerButton>
            )}
            {activePeriod && (
              <button type='button' className={secondary} onClick={exportCsv}>
                <Download size={15} /> Export {monthLabel(activePeriod)} CSV
              </button>
            )}
          </div>
        </header>
      </BlurFade>

      <div className='mb-6 grid gap-5 lg:grid-cols-3'>
        <MoneyFlow s={s} />
        <MonthCard s={s} period={activePeriod} rows={monthRows} />
      </div>

      <AnimatePresence>
        {s.dueCount > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            className='overflow-hidden'
          >
            <div className='relative overflow-hidden rounded-[24px] border border-amber-200 bg-amber-50 p-5'>
              <ShineBorder borderWidth={1.5} duration={9} shineColor={['#f59e0b', '#fde68a', '#f59e0b']} />
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div>
                  <p className='font-semibold text-amber-900'>
                    {s.dueCount} statement{s.dueCount === 1 ? '' : 's'} to pay · {usd(s.dueCents)}
                  </p>
                  <p className='mt-1 text-sm text-amber-800'>
                    Send each transfer from your bank or payment provider, then mark it paid with the reference. The doctor is emailed automatically.
                  </p>
                </div>
                <button
                  type='button'
                  onClick={() => {
                    setStatus('due');
                    document.getElementById('payout-statements')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className='inline-flex cursor-pointer items-center gap-1 rounded-full bg-amber-900 px-4 py-2 text-sm font-semibold text-amber-50 transition hover:bg-amber-800'
                >
                  Show them <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <BlurFade delay={0.12}>
        <section id='payout-statements' className={`${panel} scroll-mt-6 p-5 sm:p-6`}>
          <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <label htmlFor='po-period' className='sr-only'>
                Month
              </label>
              <select
                id='po-period'
                value={activePeriod ?? ''}
                onChange={(e) => setPeriod(e.target.value)}
                disabled={!periods.length}
                className='cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-headingColor outline-none focus:border-primaryColor'
              >
                {!periods.length && <option value=''>No statements yet</option>}
                {periods.map((p) => (
                  <option key={p} value={p}>
                    {monthLabel(p)}
                  </option>
                ))}
              </select>
              <LayoutGroup id='payout-status'>
                <nav className='flex gap-1 rounded-full bg-slate-100 p-1' aria-label='Filter statements'>
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type='button'
                      onClick={() => setStatus(f.key)}
                      aria-pressed={status === f.key}
                      className={`relative cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${status === f.key ? 'text-headingColor' : 'text-slate-500 hover:text-headingColor'}`}
                    >
                      {status === f.key && (
                        <motion.span layoutId='payout-status-pill' className='absolute inset-0 rounded-full bg-white shadow-sm' transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                      )}
                      <span className='relative'>{f.label}</span>
                    </button>
                  ))}
                </nav>
              </LayoutGroup>
            </div>
            {missing > 0 && (
              <span className='inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700'>
                <AlertTriangle size={12} /> {missing} without payout details
              </span>
            )}
          </div>

          {!activePeriod ? (
            <div className='py-12 text-center'>
              <p className='font-semibold text-headingColor'>No statements yet</p>
              <p className='mt-1 text-sm text-slate-500'>The first statements will be made on {payoutDateLabel(s.nextPayoutDate)}.</p>
            </div>
          ) : loadingRows && !rows ? (
            <div className='h-40 animate-pulse rounded-2xl bg-slate-100' />
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full min-w-[760px] text-sm'>
                <thead>
                  <tr className='border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-500'>
                    <th className='py-2.5 pr-3'>Doctor</th>
                    <th className='px-3 py-2.5'>Pay to</th>
                    <th className='px-3 py-2.5 text-right'>Consultations</th>
                    <th className='px-3 py-2.5 text-right'>Amount</th>
                    <th className='px-3 py-2.5'>Status</th>
                    <th className='py-2.5 pl-3 text-right'>
                      <span className='sr-only'>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false} mode='popLayout'>
                    {(rows ?? []).map((r, i) => (
                      <motion.tr
                        key={r._id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                        exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
                        className='border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50/70'
                      >
                        <td className='py-3 pr-3'>
                          <span className='flex items-center gap-3'>
                            <Avatar src={r.doctor.photo?.imageUrl} name={r.doctor.name} size={36} />
                            <span className='min-w-0'>
                              <span className='block truncate font-medium text-headingColor'>{r.doctor.name}</span>
                              <span className='block truncate text-xs text-slate-500'>{r.doctor.email}</span>
                            </span>
                          </span>
                        </td>
                        <td className='max-w-[240px] px-3 py-3'>
                          {r.account ? (
                            <span className='block min-w-0'>
                              <span className='block truncate font-medium text-headingColor'>{r.account.bankName}</span>
                              <span className='block truncate text-xs text-slate-500'>
                                {r.account.accountName} · ••••{r.account.accountLast4} · {r.account.currency}
                              </span>
                            </span>
                          ) : (
                            <span className='inline-flex items-center gap-1 text-xs font-medium text-red-600'>
                              <AlertTriangle size={13} /> No payout details
                            </span>
                          )}
                        </td>
                        <td className='px-3 py-3 text-right tabular-nums text-slate-600'>{r.earningCount}</td>
                        <td className='px-3 py-3 text-right font-semibold tabular-nums text-headingColor'>{usd(r.amountCents)}</td>
                        <td className='whitespace-nowrap px-3 py-3'>
                          <AnimatePresence mode='wait' initial={false}>
                            <motion.span
                              key={r.status}
                              initial={{ opacity: 0, scale: 0.85 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.85 }}
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${r.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
                            >
                              {r.status === 'paid' ? <CheckCircle2 size={12} /> : <span className='h-1.5 w-1.5 rounded-full bg-amber-500 motion-safe:animate-pulse' />}
                              {r.status === 'paid' ? `Paid ${r.paidAt ? shortDate(r.paidAt) : ''}` : 'To pay'}
                            </motion.span>
                          </AnimatePresence>
                        </td>
                        <td className='py-3 pl-3 text-right'>
                          {r.status === 'due' ? (
                            <ShimmerButton type='button' className='!px-4 !py-1.5' onClick={() => setOpenId(r._id)}>
                              Pay
                            </ShimmerButton>
                          ) : (
                            <button type='button' className={`${secondary} !px-3 !py-1.5`} onClick={() => setOpenId(r._id)}>
                              View
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
              {!rows?.length && <p className='py-10 text-center text-sm text-slate-500'>Nothing here for this filter.</p>}
            </div>
          )}
        </section>
      </BlurFade>

      {openId && <PayoutDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
};

export default AdminPayouts;
