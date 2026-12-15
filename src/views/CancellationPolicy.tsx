'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarClock,
  CalendarX2,
  ChevronDown,
  CreditCard,
  Hourglass,
  Mail,
  Stethoscope,
  UserX,
  Wallet,
} from 'lucide-react';
import { useCancellationPolicy, useDoctorPolicy } from '@/Hook/useRefunds';
import type { CancellationPolicy as Policy, DoctorPolicy } from '@/services/refund.service';
import { useAuthStore } from '@/store/authStore';
import { ScrollProgress } from '@/components/ui/magic/ScrollProgress';
import { Highlighter } from '@/components/ui/magic/Highlighter';
import { AnimatedGridPattern } from '@/components/ui/magic/AnimatedGridPattern';
import { BlurFade } from '@/components/ui/magic/BlurFade';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { RefundWindow } from '@/components/Refunds/RefundWindow';

type Audience = 'patients' | 'doctors';

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

/**
 * The cancellation policy. Everyone sees the patients' version; signed-in
 * doctors and admins can also switch to how doctors are paid (those numbers
 * come from a doctor-only endpoint). Every number comes from the server, so
 * this page can never disagree with what checkout, cancelling and payouts do.
 */
export default function CancellationPolicy() {
  const { data: policy, isLoading, isError } = useCancellationPolicy();
  const role = useAuthStore((s) => s.user?.role);
  const canSeeDoctors = role === 'doctor' || role === 'admin';
  const { data: doctorPolicy } = useDoctorPolicy(canSeeDoctors);
  const params = useSearchParams();
  const router = useRouter();
  const [picked, setAudience] = useState<Audience>(params.get('for') === 'doctors' ? 'doctors' : 'patients');
  // Patients and visitors only ever get the patients' version, whatever the link says.
  const audience: Audience = canSeeDoctors && doctorPolicy ? picked : 'patients';

  useEffect(() => {
    if (params.get('for') === 'doctors') setAudience('doctors');
  }, [params]);

  const choose = (a: Audience) => {
    setAudience(a);
    router.replace(a === 'doctors' ? '/cancellation-policy?for=doctors' : '/cancellation-policy', { scroll: false });
  };

  return (
    <div className='bg-[#f6faf9]'>
      <ScrollProgress />

      {/* Hero */}
      <section className='relative overflow-hidden border-b border-slate-100 bg-white'>
        <AnimatedGridPattern numSquares={22} maxOpacity={0.08} duration={4} className='[mask-image:radial-gradient(520px_circle_at_75%_40%,white,transparent)]' />
        <div className='container relative grid gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20'>
          <div>
            <p className='text-sm font-semibold uppercase tracking-wider text-primary-700'>Cancellation policy</p>
            <h1 className='mt-3 text-[2.4rem] font-medium leading-[1.08] tracking-tight text-headingColor sm:text-[3.2rem]'>
              Plans change. Here&apos;s <Highlighter color='#ccfbf1'>exactly</Highlighter> what happens.
            </h1>
            <p className='mt-5 max-w-[560px] text-[17px] leading-7 text-textColor'>
              {policy ? (
                <>
                  Cancel {policy.fullRefundHours} hours or more before your appointment and you get{' '}
                  <Highlighter action='underline' color='#109b8f' delay={0.5}>
                    every penny back
                  </Highlighter>
                  . After that, until it starts, you get {policy.lateRefundPercent}% back. If your doctor cancels, you always get a full refund.
                </>
              ) : (
                'Clear, fair rules for cancelling and rescheduling.'
              )}
            </p>
            {canSeeDoctors && doctorPolicy && <AudienceSwitch value={audience} onChange={choose} />}
          </div>

          <BlurFade delay={0.15}>
            <div className='relative rounded-3xl border border-slate-100 bg-white/90 p-6 shadow-xl shadow-primary-900/5 backdrop-blur'>
              <BorderBeam size={90} duration={8} />
              <p className='text-xs font-semibold uppercase tracking-wider text-slate-400'>Your refund, over time</p>
              <p className='mt-1 text-sm text-slate-600'>From the moment you book until the appointment starts.</p>
              {policy ? (
                <RefundWindow mode='demo' fullRefundHours={policy.fullRefundHours} latePercent={policy.lateRefundPercent} />
              ) : (
                <div className='mt-10 h-16 animate-pulse rounded-xl bg-slate-100' />
              )}
            </div>
          </BlurFade>
        </div>
      </section>

      <div className='container py-12 lg:py-16'>
        {isLoading && <div className='h-64 animate-pulse rounded-3xl bg-white' />}
        {isError && (
          <p className='rounded-2xl bg-amber-50 p-5 text-amber-800'>
            We couldn&apos;t load the policy just now. Please refresh, or <Link href='/contact' className='font-semibold underline'>contact us</Link>.
          </p>
        )}
        {policy && (
          <AnimatePresence mode='wait'>
            <motion.div
              key={audience}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {audience === 'doctors' && doctorPolicy ? <Doctors policy={policy} doctor={doctorPolicy} /> : <Patients policy={policy} />}
            </motion.div>
          </AnimatePresence>
        )}
        {policy && (
          <p className='mt-12 text-center text-xs text-slate-400'>
            Policy version {policy.version}. Bookings follow the version agreed to at checkout.
          </p>
        )}
      </div>
    </div>
  );
}

function AudienceSwitch({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  return (
    <div role='tablist' aria-label='Who is this for' className='mt-8 inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm'>
      {(['patients', 'doctors'] as const).map((a) => (
        <button
          key={a}
          role='tab'
          aria-selected={value === a}
          type='button'
          onClick={() => onChange(a)}
          className={`relative cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors ${value === a ? 'text-white' : 'text-slate-600 hover:text-headingColor'}`}
        >
          {value === a && <motion.span layoutId='policy-audience' className='absolute inset-0 rounded-full bg-primaryColor' transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className='relative'>For {a}</span>
        </button>
      ))}
    </div>
  );
}

function Tier({
  icon,
  percent,
  title,
  text,
  tone,
  delay,
  highlight = false,
}: {
  icon: ReactNode;
  percent: string;
  title: string;
  text: string;
  tone: 'teal' | 'amber' | 'slate';
  delay: number;
  highlight?: boolean;
}) {
  const color = tone === 'teal' ? 'text-primaryColor bg-primary-50' : tone === 'amber' ? 'text-amber-600 bg-amber-50' : 'text-slate-500 bg-slate-100';
  return (
    <BlurFade delay={delay} inView>
      <MagicCard className='h-full rounded-2xl' background='#ffffff'>
        <div className='relative h-full p-6'>
          {highlight && <BorderBeam size={60} duration={7} />}
          <div className={`grid h-11 w-11 place-items-center rounded-xl ${color}`}>{icon}</div>
          <p className={`mt-5 text-4xl font-bold tracking-tight ${tone === 'teal' ? 'text-primaryColor' : tone === 'amber' ? 'text-amber-600' : 'text-slate-400'}`}>{percent}</p>
          <p className='mt-1 font-semibold text-headingColor'>{title}</p>
          <p className='mt-2 text-sm leading-6 text-textColor'>{text}</p>
        </div>
      </MagicCard>
    </BlurFade>
  );
}

function Section({ title, kicker, children }: { title: string; kicker: string; children: ReactNode }) {
  return (
    <section className='mt-14 first:mt-0'>
      <p className='text-xs font-semibold uppercase tracking-wider text-primary-700'>{kicker}</p>
      <h2 className='mt-2 text-2xl font-semibold tracking-tight text-headingColor sm:text-3xl'>{title}</h2>
      <div className='mt-6'>{children}</div>
    </section>
  );
}

function Fact({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className='flex gap-4 rounded-2xl border border-slate-100 bg-white p-5'>
      <div className='grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primaryColor'>{icon}</div>
      <div>
        <p className='font-semibold text-headingColor'>{title}</p>
        <div className='mt-1 text-sm leading-6 text-textColor'>{children}</div>
      </div>
    </div>
  );
}

function Patients({ policy }: { policy: Policy }) {
  const h = policy.fullRefundHours;
  const late = policy.lateRefundPercent;
  return (
    <>
      <Section kicker='If you cancel' title='How much you get back'>
        <div className='grid gap-4 md:grid-cols-3'>
          <Tier delay={0} tone='teal' icon={<CalendarX2 size={20} />} percent='100%' title={`${h} hours or more before`} text='A full refund of everything you paid, back to the card or account you paid with.' />
          <Tier delay={0.08} tone='amber' icon={<Hourglass size={20} />} percent={`${late}%`} title={`Less than ${h} hours before`} text={`You can still cancel until the appointment starts, and get ${late}% of what you paid back. The time is released for another patient.`} />
          <Tier delay={0.16} tone='slate' icon={<UserX size={20} />} percent='0%' title='After it starts, or a missed appointment' text='Once your appointment has started, or if you don’t join, it can’t be refunded. Your doctor kept that time for you.' />
        </div>
        <BlurFade delay={0.2} inView>
          <div className='relative mt-4 flex flex-col gap-4 overflow-hidden rounded-2xl bg-primaryColor p-6 text-white sm:flex-row sm:items-center'>
            <BorderBeam size={80} duration={6} colorFrom='#ffffff' colorTo='#99f6e4' />
            <div className='grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15'>
              <Stethoscope size={20} />
            </div>
            <div>
              <p className='text-lg font-semibold'>If your doctor cancels, you always get 100% back.</p>
              <p className='mt-1 text-sm text-white/80'>Automatically, with nothing to ask for. The same applies if your payment went through but your time couldn’t be kept.</p>
            </div>
          </div>
        </BlurFade>
      </Section>

      <Section kicker='Before you cancel' title='Moving is free'>
        <div className='grid gap-4 md:grid-cols-2'>
          <Fact icon={<CalendarClock size={18} />} title={`Reschedule up to ${policy.rescheduleCutoffHours} hours before`}>
            Pick a new time with the same doctor at no cost, up to {policy.maxReschedules} times per appointment. Within {policy.rescheduleCutoffHours} hours you can still cancel.
          </Fact>
          <Fact icon={<BadgeCheck size={18} />} title='You see your refund before you confirm'>
            When you cancel, we show exactly how much you&apos;ll get back for that moment, before anything happens.
          </Fact>
        </div>
      </Section>

      <Section kicker='Getting your money' title='How refunds are paid'>
        <div className='grid gap-4 md:grid-cols-3'>
          <Fact icon={<CreditCard size={18} />} title='Back where it came from'>
            To the same card or account, in the same currency you paid in.
          </Fact>
          <Fact icon={<Banknote size={18} />} title={policy.refundDays}>
            We send refunds straight away. How quickly they appear depends on your bank.
          </Fact>
          <Fact icon={<Mail size={18} />} title='We keep you posted'>
            You get an email when your refund is sent, and you can follow it in your appointments.
          </Fact>
        </div>
      </Section>

      <Faq
        items={[
          ['Why isn’t a late cancellation fully refunded?', `Your doctor sets that time aside for you, and with less than ${h} hours’ notice it usually can’t be given to someone else. Returning ${late}% is a fair middle ground.`],
          ['What if something urgent happened?', 'Contact us. Our team looks at every request and can make an exception, for example for a medical emergency.'],
          ['What if my call didn’t work?', 'If the consultation couldn’t happen because of a problem on our side or the doctor’s, contact us and we’ll refund you.'],
          ['Does the time zone matter?', 'All the times we show you, including the refund deadline, are in your own time zone.'],
        ]}
      />
      <Cta />
    </>
  );
}

function Doctors({ policy, doctor: d }: { policy: Policy; doctor: DoctorPolicy }) {
  const h = policy.fullRefundHours;
  return (
    <>
      <Section kicker='Getting paid' title='How your earnings work'>
        <div className='grid gap-4 md:grid-cols-3'>
          <Tier delay={0} tone='teal' icon={<Wallet size={20} />} percent={`${d.doctorSharePercent}%`} title='Your share' text={`Of your consultation price, after the payment processor’s fee. CareConnect keeps ${d.commissionPercent}% to run the platform.`} />
          <Tier delay={0.08} tone='teal' icon={<CalendarClock size={20} />} percent={ordinal(d.payoutDay)} title='Paid monthly' text={`Everyone is paid once a month on the ${ordinal(d.payoutDay)}. Earnings that aren’t ready yet move to the next ${ordinal(d.payoutDay)}.`} />
          <Tier delay={0.16} tone='teal' icon={<Hourglass size={20} />} percent={`${d.holdHours}h`} title='Ready after the consultation' text={`An earning is ready ${d.holdHours} hours after the consultation ends, leaving time for any problem to be reported.`} />
        </div>
      </Section>

      <Section kicker='When plans change' title='What cancellations mean for you'>
        <div className='overflow-hidden rounded-2xl border border-slate-100 bg-white'>
          {[
            [`The patient cancels ${h}+ hours before`, 'They get a full refund. The time goes back on your calendar, so it can be booked again.', 'No earning'],
            [`The patient cancels within ${h} hours`, 'They get part of their payment back. What they don’t get back is shared the usual way, so you’re paid for the time you kept free.', 'Part earning'],
            ['The patient doesn’t show up', 'Not refunded. You’re paid your full share.', 'Full earning'],
            ['You decline or cancel', 'The patient gets a full refund automatically. Please only cancel when you must: patients rely on you.', 'No earning'],
            ['A refund after you were paid', 'If our team refunds a consultation you were already paid for, the amount comes off your next payout.', 'Deducted later'],
          ].map(([when, what, tag], i) => (
            <BlurFade key={when} delay={i * 0.05} inView>
              <div className='grid gap-2 border-b border-slate-100 p-5 last:border-0 sm:grid-cols-[240px_1fr_auto] sm:items-center sm:gap-6'>
                <p className='font-semibold text-headingColor'>{when}</p>
                <p className='text-sm leading-6 text-textColor'>{what}</p>
                <span className={`justify-self-start rounded-full px-3 py-1 text-xs font-semibold ${tag === 'Full earning' ? 'bg-primary-50 text-primary-700' : tag === 'Part earning' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                  {tag}
                </span>
              </div>
            </BlurFade>
          ))}
        </div>
      </Section>

      <Section kicker='Your dashboard' title='Where to see it all'>
        <div className='grid gap-4 md:grid-cols-2'>
          <Fact icon={<Banknote size={18} />} title='Earnings tab'>
            Your next payout, every consultation&apos;s share, refunds and fees, and totals for this month, last month and up to a year.
          </Fact>
          <Fact icon={<Mail size={18} />} title='Statements by email'>
            We email you when your monthly statement is ready and when the money is sent.
          </Fact>
        </div>
      </Section>

      <Faq
        items={[
          ['Why is the processor fee taken before the split?', 'Card and bank payments cost a small fee per payment. Taking it off first means it’s shared fairly in the same proportion as the consultation itself.'],
          ['Can I set my own cancellation rules?', 'Not yet: one clear policy for every doctor keeps things simple for patients. Tell us if you need something different.'],
          ['What if a patient complains?', 'Our team reviews it with you before any refund is made after a consultation has happened.'],
        ]}
      />
      <Cta doctors />
    </>
  );
}

function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section kicker='Questions' title='Good to know'>
      <div className='divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white'>
        {items.map(([q, a], i) => (
          <div key={q}>
            <button
              type='button'
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              className='flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left font-semibold text-headingColor hover:bg-slate-50'
            >
              {q}
              <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${open === i ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className='overflow-hidden'>
                  <p className='px-5 pb-5 text-sm leading-6 text-textColor'>{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Cta({ doctors = false }: { doctors?: boolean }) {
  return (
    <div className='mt-14 flex flex-col items-start justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 sm:flex-row sm:items-center sm:p-8'>
      <div>
        <p className='text-lg font-semibold text-headingColor'>{doctors ? 'Questions about a payout?' : 'Need help with a booking?'}</p>
        <p className='mt-1 text-sm text-textColor'>Our team usually replies within a working day.</p>
      </div>
      <div className='flex gap-2'>
        <Link href={doctors ? '/dashboard/profile/me?tab=earnings' : '/users/profile/me?tab=appointments'} className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-headingColor hover:border-primaryColor/50'>
          {doctors ? 'Your earnings' : 'Your appointments'}
        </Link>
        <Link href='/contact' className='inline-flex items-center gap-1.5 rounded-xl bg-primaryColor px-4 py-2.5 text-sm font-semibold text-white hover:bg-primaryColor2'>
          Contact us <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
