'use client';

import { useRef } from 'react';
import { CreditCard, HeartPulse, Landmark } from 'lucide-react';
import type { AppointmentRefund } from '@/types/doctors.ds';
import { AnimatedBeam } from '../ui/magic/AnimatedBeam';
import { NumberTicker } from '../ui/magic/NumberTicker';
import { money } from '@/services/refund.service';
import { refundSentence } from './RefundStatus';

/**
 * Where a refund is: CareConnect → payment provider → the patient's card, with
 * beams of light (Magic UI "Animated Beam") flowing along the path. The beams
 * keep moving while the refund travels and settle into a solid line once
 * it has arrived.
 */
export function RefundJourney({ refund, provider }: { refund: AppointmentRefund; provider?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);
  const c = useRef<HTMLDivElement>(null);
  const done = refund.status === 'succeeded';
  const failed = refund.status === 'failed';
  const decimals = refund.amount !== undefined && !Number.isInteger(refund.amount) ? 2 : 0;
  const currencySymbol = refund.currency ? money(0, refund.currency).replace(/[\d.,\s]/g, '') : '';

  const node = 'relative z-10 grid h-12 w-12 place-items-center rounded-2xl border bg-white shadow-sm';

  return (
    <div className='rounded-2xl border border-slate-100 bg-gradient-to-b from-white to-primary-50/40 p-4'>
      <div className='flex items-baseline justify-between gap-3'>
        <p className='text-[11px] font-semibold uppercase tracking-wider text-primaryColor'>{done ? 'Refunded' : failed ? 'Refund delayed' : 'Refund on its way'}</p>
        <p className='text-xs text-slate-500'>{refund.percent}% of what you paid</p>
      </div>
      <p className='mt-1 text-3xl font-bold tabular-nums tracking-tight text-headingColor'>
        {refund.amount !== undefined && refund.currency ? (
          <NumberTicker value={refund.amount} decimalPlaces={decimals} prefix={currencySymbol} />
        ) : (
          `${refund.percent}%`
        )}
      </p>

      <div ref={box} className='relative mt-4 flex items-center justify-between px-1'>
        <div className='flex flex-col items-center gap-1.5'>
          <div ref={a} className={`${node} border-primary-200 text-primaryColor`}>
            <HeartPulse size={20} />
          </div>
          <span className='text-[11px] text-slate-500'>CareConnect</span>
        </div>
        <div className='flex flex-col items-center gap-1.5'>
          <div ref={b} className={`${node} border-slate-200 text-slate-600`}>
            <Landmark size={19} />
          </div>
          <span className='text-[11px] text-slate-500'>{provider === 'flw' ? 'Flutterwave' : 'Stripe'}</span>
        </div>
        <div className='flex flex-col items-center gap-1.5'>
          <div ref={c} className={`${node} ${done ? 'border-primary-300 bg-primary-50 text-primaryColor' : 'border-slate-200 text-slate-600'}`}>
            <CreditCard size={19} />
          </div>
          <span className='text-[11px] text-slate-500'>Your card</span>
        </div>
        <AnimatedBeam containerRef={box} fromRef={a} toRef={b} curvature={-18} duration={2.6} once={done} pathOpacity={done ? 0.6 : 0.2} pathColor={done ? '#109b8f' : '#94a3b8'} gradientStartColor={failed ? '#f59e0b' : '#14b8a6'} gradientStopColor={failed ? '#fbbf24' : '#0ea5e9'} />
        <AnimatedBeam containerRef={box} fromRef={b} toRef={c} curvature={-18} duration={2.6} delay={0.9} once={done} pathOpacity={done ? 0.6 : 0.2} pathColor={done ? '#109b8f' : '#94a3b8'} gradientStartColor={failed ? '#f59e0b' : '#14b8a6'} gradientStopColor={failed ? '#fbbf24' : '#0ea5e9'} />
      </div>

      <p className='mt-4 text-xs leading-relaxed text-slate-600'>{refundSentence(refund)}</p>
    </div>
  );
}
