'use client';

import { FormEvent, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Hourglass,
  Landmark,
  Lock,
  Pencil,
  Receipt,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Avatar, Card, CardHeader, EmptyState, Field, fieldClass, secondaryBtn } from '../shared/ui';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { NumberTicker } from '@/components/ui/magic/NumberTicker';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { CircularProgress } from '@/components/ui/magic/CircularProgress';
import { ShineBorder } from '@/components/ui/magic/ShineBorder';
import { ShimmerButton } from '@/components/ui/magic/ShimmerButton';
import { AnimatedGridPattern } from '@/components/ui/magic/AnimatedGridPattern';
import { AnimatedShinyText } from '@/components/ui/magic/AnimatedShinyText';
import { useEarnings, useEarningsSummary, useMyPayoutAccount, useMyPayouts, useSavePayoutAccount } from '@/Hook/usePayouts';
import { Earning, EarningsSummary, monthLabel, ordinal, PayoutAccount, payoutDateLabel, usd } from '@/services/payout.service';
import { handleAxiosError } from '@/utils/axiosError';
import AccruedEarnings from './AccruedEarnings';
import { COUNTRY_CODES, countryName, currencies, currencyFor } from './payoutCountries';

const DAY = 86_400_000;
const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY));
const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const shortDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** How far through the current payout month we are: last payout day → next one. */
const cycleProgress = (nextIso: string) => {
  const next = new Date(nextIso);
  const prev = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() - 1, next.getUTCDate()));
  const total = Math.round((next.getTime() - prev.getTime()) / DAY);
  return { total, elapsed: Math.min(total, Math.max(0, total - daysUntil(nextIso))) };
};

// ── Status of one earnings line ───────────────────────────────────────────
type StatusLook = { label: string; dot: string; text: string; pulse?: boolean };
const earningStatus = (e: Earning, nextPayout: string): StatusLook => {
  if (e.status === 'void') return { label: 'Cancelled', dot: 'bg-slate-300', text: 'text-slate-500' };
  if (e.status === 'paid') return { label: e.payout?.paidAt ? `Paid ${shortDate(e.payout.paidAt)}` : 'Paid', dot: 'bg-emerald-500', text: 'text-emerald-700' };
  if (e.status === 'in_payout') return { label: e.payout ? `On ${monthLabel(e.payout.period)} statement` : 'On statement', dot: 'bg-amber-500', text: 'text-amber-700', pulse: true };
  if (!e.availableAt) return { label: 'Awaiting a time', dot: 'bg-slate-300', text: 'text-slate-500' };
  if (new Date(e.availableAt) <= new Date(nextPayout)) return { label: `For ${payoutDateLabel(nextPayout)}`, dot: 'bg-primaryColor', text: 'text-primaryColor', pulse: true };
  return { label: 'Next month', dot: 'bg-secondary-500', text: 'text-secondary-700' };
};

const StatusPill = ({ s }: { s: StatusLook }) => (
  <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium ${s.text}`}>
    <span className='relative flex h-2 w-2'>
      {s.pulse && <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 motion-safe:animate-ping ${s.dot}`} />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${s.dot}`} />
    </span>
    {s.label}
  </span>
);

// ── Hero: next payout ─────────────────────────────────────────────────────
const NextPayoutHero = ({ s }: { s: EarningsSummary }) => {
  const pct = Math.round(s.commissionRate * 100);
  const days = daysUntil(s.nextPayoutDate);
  const { total, elapsed } = cycleProgress(s.nextPayoutDate);
  const earned = s.lifetimeGrossCents - (s.lifetimeProcessorFeeCents ?? 0) - s.lifetimeCommissionCents;

  return (
    <BlurFade>
      <section className='relative overflow-hidden rounded-[28px] bg-gradient-to-br from-primary-950 via-primary-800 to-primary-600 p-6 text-white shadow-[0_20px_40px_-20px_rgba(3,44,41,0.6)] sm:p-8'>
        <AnimatedGridPattern maxOpacity={0.1} width={32} height={32} className='text-white stroke-white/[0.06] [mask-image:radial-gradient(520px_circle_at_85%_20%,white,transparent)]' />
        <BorderBeam size={160} duration={10} colorFrom='#a7f3d0' colorTo='#ffffff' />
        <div className='relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center'>
          <div>
            <span className='inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur'>
              <Sparkles size={13} className='text-primary-200' />
              <AnimatedShinyText tone='light'>Next payout · {payoutDateLabel(s.nextPayoutDate)}</AnimatedShinyText>
            </span>
            <p className='mt-5 text-[13px] font-medium uppercase tracking-[0.14em] text-white/60'>You’ll receive</p>
            <p className='mt-1 text-[46px] font-semibold leading-none tracking-tight sm:text-[60px]'>
              <NumberTicker value={s.nextPayoutCents / 100} decimalPlaces={2} prefix='$' />
            </p>
            <p className='mt-3 max-w-md text-sm leading-6 text-white/75'>
              From consultations that end before {payoutDateLabel(s.nextPayoutDate)}, after a {s.holdHours}-hour check. You keep {100 - pct}% of every fee, after the payment processor’s charge.
            </p>
            <dl className='mt-6 grid max-w-xl grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur 2xl:grid-cols-4 [&>div]:border-white/10 [&>div:nth-child(odd)]:border-r [&>div:nth-child(-n+2)]:border-b 2xl:[&>div]:border-b-0 2xl:[&>div]:border-r 2xl:[&>div:last-child]:border-r-0'>
              {[
                { k: 'Fees', v: usd(s.lifetimeGrossCents) },
                { k: 'Processing', v: `−${usd(s.lifetimeProcessorFeeCents ?? 0)}` },
                { k: 'Commission', v: `−${usd(s.lifetimeCommissionCents)}` },
                { k: 'You earned', v: usd(earned), strong: true },
              ].map((x) => (
                <div key={x.k} className='px-3 py-3 sm:px-4'>
                  <dt className='truncate text-[11px] uppercase tracking-wide text-white/55'>{x.k}</dt>
                  <dd className={`mt-0.5 whitespace-nowrap text-sm tabular-nums sm:text-base ${x.strong ? 'font-semibold text-white' : 'text-white/85'}`}>{x.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className='flex items-center gap-5 lg:flex-col lg:gap-3'>
            <CircularProgress
              value={elapsed}
              max={total}
              primary='#a7f3d0'
              secondary='rgba(255,255,255,0.12)'
              strokeWidth={8}
              className='size-32 sm:size-40'
              label={`${days} days until payout`}
            >
              <span className='text-3xl font-semibold tabular-nums sm:text-4xl'>{days}</span>
              <span className='text-[11px] uppercase tracking-wide text-white/60'>{days === 1 ? 'day left' : 'days left'}</span>
            </CircularProgress>
            <p className='max-w-[180px] text-xs leading-5 text-white/60 lg:text-center'>
              {s.consultations} paid consultation{s.consultations === 1 ? '' : 's'} so far. Paid on the {ordinal(s.payoutDay)} of every month.
            </p>
          </div>
        </div>
      </section>
    </BlurFade>
  );
};

// ── Where the money is: four steps ────────────────────────────────────────
const MoneyJourney = ({ s }: { s: EarningsSummary }) => {
  const reduce = useReducedMotion();
  const steps = [
    { key: 'later', label: 'Earning', cents: s.laterCents, icon: <Hourglass size={16} />, hint: 'Held for a later payout' },
    { key: 'next', label: 'Next payout', cents: s.nextPayoutCents, icon: <Wallet size={16} />, hint: payoutDateLabel(s.nextPayoutDate), active: true },
    { key: 'statement', label: 'Being sent', cents: s.onStatementCents, icon: <Send size={16} />, hint: 'On a statement, on its way' },
    {
      key: 'paid',
      label: 'Paid to you',
      cents: s.paidCents,
      icon: <Check size={16} />,
      hint: s.lastPayout ? `Last ${usd(s.lastPayout.amountCents)} · ${shortDate(s.lastPayout.paidAt)}` : 'No payouts yet',
    },
  ];

  return (
    <div className='relative'>
      <motion.div
        aria-hidden='true'
        className='absolute left-[12.5%] right-[12.5%] top-9 hidden h-px origin-left bg-gradient-to-r from-primary-200 via-primaryColor/40 to-emerald-300 xl:block'
        initial={{ scaleX: reduce ? 1 : 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      />
      <ol className='relative grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {steps.map((t, i) => (
          <BlurFade key={t.key} as='li' delay={0.08 * i + 0.1}>
            <MagicCard className='relative h-full rounded-2xl'>
              {t.active && <ShineBorder borderWidth={1.5} duration={10} shineColor={['#47b4aa', '#a7f3d0', '#0c8075']} />}
              <div className='p-5'>
                <div className='flex items-center gap-3'>
                  <span
                    className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white ${t.active ? 'bg-primaryColor text-white' : 'bg-primary-50 text-primaryColor'}`}
                  >
                    {t.icon}
                  </span>
                  <p className='truncate text-[13px] font-medium text-slate-500'>{t.label}</p>
                </div>
                <p className='mt-3 text-2xl font-semibold text-headingColor sm:text-[26px]'>
                  <NumberTicker value={t.cents / 100} decimalPlaces={2} prefix='$' delay={0.1 * i} />
                </p>
                <p className='mt-1 truncate text-xs text-slate-400'>{t.hint}</p>
              </div>
            </MagicCard>
          </BlurFade>
        ))}
      </ol>
    </div>
  );
};

// ── Payout details: bank card or form ─────────────────────────────────────
const BankCard = ({ account }: { account: PayoutAccount }) => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        if (reduce || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -8, y: ((e.clientX - r.left) / r.width - 0.5) * 10 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      animate={{ rotateX: tilt.x, rotateY: tilt.y }}
      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      style={{ transformPerspective: 900 }}
      className='relative aspect-[1.7/1] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 via-primary-700 to-primary-500 p-5 text-white shadow-[0_18px_30px_-18px_rgba(3,44,41,0.7)]'
    >
      <div className='pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10' />
      <div className='pointer-events-none absolute -bottom-16 -left-6 h-40 w-40 rounded-full bg-white/[0.06]' />
      <div className='relative flex h-full flex-col justify-between'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <p className='text-[11px] uppercase tracking-[0.14em] text-white/60'>Paid into</p>
            <p className='truncate text-base font-semibold'>{account.bankName}</p>
          </div>
          <span className='rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold tracking-wide'>{account.currency}</span>
        </div>
        <span aria-hidden='true' className='h-7 w-10 rounded-md bg-gradient-to-br from-amber-200 to-amber-400/80 shadow-inner' />
        <div>
          <p className='font-mono text-lg tracking-[0.18em] tabular-nums' aria-label={`Account ending ${account.accountLast4}`}>
            •••• •••• {account.accountLast4}
          </p>
          <div className='mt-1 flex items-center justify-between gap-3 text-xs text-white/70'>
            <span className='truncate'>{account.accountName}</span>
            <span className='shrink-0'>{account.country ? countryName(account.country) : ''}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const PayoutAccountCard = ({ account, canSave, payoutDay }: { account: PayoutAccount | null; canSave: boolean; payoutDay: number }) => {
  const [editing, setEditing] = useState(!account);
  const save = useSavePayoutAccount();
  const [form, setForm] = useState(() => {
    const country = account?.country ?? 'NG';
    return {
      country,
      currency: account?.currency ?? currencyFor(country),
      bankName: account?.bankName ?? '',
      accountName: account?.accountName ?? '',
      accountNumber: '',
      routingCode: account?.routingCode ?? '',
    };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const countries = useMemo(() => COUNTRY_CODES.map((c) => ({ code: c, name: countryName(c) })).sort((a, b) => a.name.localeCompare(b.name)), []);

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k])
      setErrors((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.bankName.trim().length < 2) next.bankName = 'Enter your bank’s name';
    if (form.accountName.trim().length < 2) next.accountName = 'Enter the name on the account';
    if (!/^[A-Za-z0-9]{4,34}$/.test(form.accountNumber.replace(/[\s-]/g, ''))) next.accountNumber = 'Enter a valid account number or IBAN';
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate(
      { ...form, routingCode: form.routingCode.trim() || undefined },
      {
        onSuccess: () => {
          toast.success('Payout details saved');
          setForm((f) => ({ ...f, accountNumber: '' }));
          setEditing(false);
        },
        onError: (err) => toast.error(handleAxiosError(err)),
      }
    );
  };

  return (
    <Card className='relative h-full overflow-hidden' >
      {!account && <ShineBorder borderWidth={1.5} duration={8} shineColor={['#f59e0b', '#fcd34d', '#47b4aa']} />}
      <CardHeader
        icon={<Landmark size={18} />}
        title='Payout details'
        description={`The bank account we pay you into on the ${ordinal(payoutDay)} of each month.`}
        action={
          account && !editing ? (
            <button type='button' onClick={() => setEditing(true)} className={`${secondaryBtn} !px-3 !py-1.5`}>
              <Pencil size={14} /> Change
            </button>
          ) : null
        }
      />
      <div id='payout-details' className='px-5 pb-5 sm:px-6'>
        <AnimatePresence mode='wait' initial={false}>
          {!editing && account ? (
            <motion.div
              key='card'
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.25 }}
              className='space-y-3'
            >
              <BankCard account={account} />
              {account.updatedAt && (
                <p className='flex items-center gap-1.5 text-xs text-slate-400'>
                  <Lock size={12} /> Encrypted · updated {shortDate(account.updatedAt)}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.form
              key='form'
              onSubmit={submit}
              noValidate
              initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
              transition={{ duration: 0.25 }}
              className='grid gap-4 sm:grid-cols-2'
            >
              {!canSave && (
                <p className='rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800 sm:col-span-2'>
                  Saving payout details is temporarily unavailable. Please try again later.
                </p>
              )}
              <Field label='Country of the bank' htmlFor='po-country'>
                <select
                  id='po-country'
                  className={fieldClass}
                  value={form.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value, currency: currencyFor(e.target.value) }))}
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Account currency' htmlFor='po-currency'>
                <select id='po-currency' className={fieldClass} value={form.currency} onChange={(e) => set('currency')(e.target.value)}>
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Bank name' htmlFor='po-bank' error={errors.bankName}>
                <input id='po-bank' className={fieldClass} value={form.bankName} onChange={(e) => set('bankName')(e.target.value)} autoComplete='off' maxLength={120} />
              </Field>
              <Field label='Name on the account' htmlFor='po-name' error={errors.accountName}>
                <input id='po-name' className={fieldClass} value={form.accountName} onChange={(e) => set('accountName')(e.target.value)} autoComplete='name' maxLength={120} />
              </Field>
              <Field
                label={account ? 'New account number or IBAN' : 'Account number or IBAN'}
                htmlFor='po-number'
                error={errors.accountNumber}
                hint={account ? `Currently ••••${account.accountLast4}. Enter the full number again to change it.` : undefined}
              >
                <input
                  id='po-number'
                  className={`${fieldClass} tabular-nums`}
                  value={form.accountNumber}
                  onChange={(e) => set('accountNumber')(e.target.value)}
                  autoComplete='off'
                  spellCheck={false}
                  maxLength={40}
                />
              </Field>
              <Field label='Sort code, routing number or SWIFT (if needed)' htmlFor='po-routing'>
                <input id='po-routing' className={fieldClass} value={form.routingCode} onChange={(e) => set('routingCode')(e.target.value)} autoComplete='off' maxLength={40} />
              </Field>
              <div className='flex flex-wrap items-center justify-between gap-3 sm:col-span-2'>
                <p className='flex items-center gap-1.5 text-xs text-slate-500'>
                  <Lock size={13} /> Stored encrypted. We email you whenever these details change.
                </p>
                <div className='flex gap-2'>
                  {account && (
                    <button type='button' className={`${secondaryBtn} !rounded-full`} onClick={() => setEditing(false)}>
                      Cancel
                    </button>
                  )}
                  <ShimmerButton type='submit' disabled={save.isPending || !canSave}>
                    {save.isPending ? 'Saving…' : 'Save payout details'}
                  </ShimmerButton>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
};

// ── Monthly statements: a timeline ────────────────────────────────────────
const Statements = ({ s }: { s: EarningsSummary }) => {
  const { data: payouts } = useMyPayouts();
  return (
    <Card className='h-full'>
      <CardHeader icon={<ArrowDownToLine size={18} />} title='Monthly statements' description={`Made on the ${ordinal(s.payoutDay)} of each month and paid to your bank.`} />
      {!payouts?.length ? (
        <EmptyState icon={<ArrowDownToLine size={20} />} title='No statements yet' description={`Your first statement will be made on ${payoutDateLabel(s.nextPayoutDate)}.`} />
      ) : (
        <ol className='relative mx-5 mb-5 border-l border-slate-100 sm:mx-6'>
          {payouts.map((p, i) => (
            <BlurFade key={p._id} as='li' delay={0.06 * i} direction='left' className='relative pb-5 pl-6 last:pb-1'>
              <span
                className={`absolute -left-[9px] top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full ring-4 ring-white ${p.status === 'paid' ? 'bg-emerald-500 text-white' : 'bg-amber-400'}`}
              >
                {p.status === 'paid' ? <Check size={11} strokeWidth={3} /> : <span className='h-1.5 w-1.5 rounded-full bg-white motion-safe:animate-pulse' />}
              </span>
              <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
                <p className='font-medium text-headingColor'>{monthLabel(p.period)}</p>
                <p className='font-semibold tabular-nums text-headingColor'>{usd(p.amountCents)}</p>
              </div>
              <p className='mt-0.5 text-xs text-slate-500'>
                {p.earningCount} consultation{p.earningCount === 1 ? '' : 's'} · fees {usd(p.grossCents)} · CareConnect {usd(p.commissionCents)}
              </p>
              <p className={`mt-1 text-xs font-medium ${p.status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                {p.status === 'paid' ? `Paid ${p.paidAt ? shortDate(p.paidAt) : ''}${p.reference ? ` · ref ${p.reference}` : ''}` : 'Being sent to your bank'}
              </p>
            </BlurFade>
          ))}
        </ol>
      )}
    </Card>
  );
};

// ── Earnings history ──────────────────────────────────────────────────────
const History = ({ s }: { s: EarningsSummary }) => {
  const [page, setPage] = useState(1);
  const [dir, setDir] = useState(1);
  const { data: list, isFetching } = useEarnings(page);
  const pct = Math.round(s.commissionRate * 100);
  const go = (d: number) => {
    setDir(d);
    setPage((p) => p + d);
  };

  return (
    <Card className='overflow-hidden'>
      <CardHeader icon={<Receipt size={18} />} title='Earnings history' description={`Each paid consultation: your price, less the payment processor’s charge and CareConnect’s ${pct}%.`} />
      {!list?.items.length ? (
        <EmptyState icon={<Receipt size={20} />} title='No earnings yet' description='When a patient pays for a consultation with you, it appears here.' />
      ) : (
        <>
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[720px] text-sm'>
              <thead>
                <tr className='whitespace-nowrap border-y border-slate-100 bg-slate-50/60 text-left text-xs font-medium uppercase tracking-wide text-slate-500'>
                  <th className='px-5 py-2.5 sm:px-6'>Patient</th>
                  <th className='px-3 py-2.5'>Consultation</th>
                  <th className='px-3 py-2.5 text-right'>Fee</th>
                  <th className='px-3 py-2.5 text-right'>Processing</th>
                  <th className='px-3 py-2.5 text-right'>You earn</th>
                  <th className='px-5 py-2.5 sm:px-6'>Status</th>
                </tr>
              </thead>
              <AnimatePresence mode='wait' initial={false} custom={dir}>
                <motion.tbody
                  key={list.page}
                  custom={dir}
                  initial={{ opacity: 0, x: 24 * dir }}
                  animate={{ opacity: isFetching ? 0.6 : 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 * dir }}
                  transition={{ duration: 0.22 }}
                >
                  {list.items.map((e, i) => {
                    const patient = e.booking?.user;
                    return (
                      <BlurFade key={e._id} as='tr' delay={0.035 * i} className='group border-b border-slate-50 transition-colors last:border-0 hover:bg-primary-50/40'>
                        <td className='px-5 py-3 sm:px-6'>
                          {e.type === 'adjustment' ? (
                            <span className='text-slate-600'>{e.note ?? 'Adjustment'}</span>
                          ) : (
                            <span className='flex items-center gap-2.5'>
                              <Avatar src={patient?.photo?.imageUrl} name={patient?.name ?? 'Patient'} size={30} />
                              <span className='min-w-0'>
                                <span className='block truncate font-medium text-headingColor'>{patient?.name ?? 'Patient'}</span>
                                {e.booking?.status === 'cancelled' && (
                                  <span className='block text-[11px] text-slate-500'>
                                    {e.booking.cancelledBy === 'doctor' ? 'You cancelled' : 'Patient cancelled'}
                                    {e.booking.refund ? ` · ${e.booking.refund.percent}% refunded` : ''}
                                  </span>
                                )}
                              </span>
                            </span>
                          )}
                        </td>
                        <td className='px-3 py-3 text-slate-600'>{e.appointmentStart ? shortDateTime(e.appointmentStart) : '—'}</td>
                        <td className='px-3 py-3 text-right tabular-nums text-slate-500'>{usd(e.grossCents)}</td>
                        <td className='px-3 py-3 text-right tabular-nums text-slate-400'>{e.processorFeeCents ? usd(-e.processorFeeCents) : '—'}</td>
                        <td
                          className={`px-3 py-3 text-right font-semibold tabular-nums ${e.status === 'void' ? 'text-slate-400 line-through' : e.amountCents < 0 ? 'text-red-600' : 'text-headingColor'}`}
                        >
                          {usd(e.amountCents)}
                        </td>
                        <td className='px-5 py-3 sm:px-6'>
                          <StatusPill s={earningStatus(e, s.nextPayoutDate)} />
                        </td>
                      </BlurFade>
                    );
                  })}
                </motion.tbody>
              </AnimatePresence>
            </table>
          </div>
          {list.pages > 1 && (
            <div className='flex items-center justify-between border-t border-slate-50 px-5 py-3 text-sm text-slate-500 sm:px-6'>
              <span>
                Page {list.page} of {list.pages}
              </span>
              <div className='flex gap-2'>
                <button type='button' className={`${secondaryBtn} !px-2.5 !py-1.5`} disabled={page <= 1} onClick={() => go(-1)} aria-label='Previous page'>
                  <ChevronLeft size={16} />
                </button>
                <button type='button' className={`${secondaryBtn} !px-2.5 !py-1.5`} disabled={page >= list.pages} onClick={() => go(1)} aria-label='Next page'>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────
const Earnings = () => {
  const { data: s, isLoading, isError, error } = useEarningsSummary();
  const { data: acct } = useMyPayoutAccount();

  if (isLoading) {
    return (
      <div className='space-y-4' aria-busy='true'>
        <div className='h-64 animate-pulse rounded-[28px] bg-slate-100' />
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className='h-32 animate-pulse rounded-2xl bg-slate-100' />
          ))}
        </div>
      </div>
    );
  }
  if (isError || !s) return <p className='rounded-2xl bg-red-50 p-4 text-sm text-red-700'>{handleAxiosError(error)}</p>;

  const missingAccount = acct && !acct.account;

  return (
    <div className='space-y-6'>
      <AnimatePresence>
        {missingAccount && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className='overflow-hidden'
          >
            <div className='relative flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'>
              <AlertTriangle size={18} className='shrink-0' />
              <p className='min-w-0 flex-1'>
                <span className='font-semibold'>Add your payout details</span> so we can pay you on {payoutDateLabel(s.nextPayoutDate)}. Your earnings are kept safe until then.
              </p>
              <a href='#payout-details' className='inline-flex items-center gap-1 font-semibold text-amber-900 underline-offset-4 hover:underline'>
                Add details <ArrowRight size={14} />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NextPayoutHero s={s} />
      <BlurFade inView>
        <AccruedEarnings />
      </BlurFade>
      <MoneyJourney s={s} />

      <div className='grid gap-6 xl:grid-cols-2'>
        <BlurFade inView>
          {acct && <PayoutAccountCard key={acct.account?.updatedAt ?? 'new'} account={acct.account} canSave={acct.canSave} payoutDay={s.payoutDay} />}
        </BlurFade>
        <BlurFade inView delay={0.08}>
          <Statements s={s} />
        </BlurFade>
      </div>

      <BlurFade inView>
        <History s={s} />
      </BlurFade>
    </div>
  );
};

export default Earnings;
