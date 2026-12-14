'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, ShieldCheck } from 'lucide-react';
import type { CancellationPolicy } from '@/services/refund.service';
import { clock, shortDay } from '@/utils/appointmentTime';

/**
 * The cancellation policy at checkout, for this exact appointment ("full
 * refund until Tue 9:00"), and the agreement the server requires before it
 * starts a payment.
 */
export default function CheckoutPolicy({
  policy,
  slotStart,
  agreed,
  onAgree,
}: {
  policy: CancellationPolicy;
  slotStart: string;
  agreed: boolean;
  onAgree: (v: boolean) => void;
}) {
  const fullUntil = new Date(new Date(slotStart).getTime() - policy.fullRefundHours * 3_600_000);
  const fullUntilPast = fullUntil.getTime() <= Date.now();
  const rows = [
    fullUntilPast
      ? { tone: 'bg-amber-400', text: `This appointment is less than ${policy.fullRefundHours} hours away: cancelling gets ${policy.lateRefundPercent}% back` }
      : { tone: 'bg-primaryColor', text: `Full refund if you cancel by ${shortDay(fullUntil)}, ${clock(fullUntil)}` },
    ...(fullUntilPast ? [] : [{ tone: 'bg-amber-400', text: `${policy.lateRefundPercent}% back if you cancel after that, before it starts` }]),
    { tone: 'bg-slate-400', text: 'No refund once it has started or if you miss it' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className='mt-4 rounded-xl border border-slate-200 p-3.5'>
      <p className='flex items-center gap-1.5 text-xs font-semibold text-headingColor'>
        <ShieldCheck size={14} className='text-primaryColor' aria-hidden /> Cancellation policy
      </p>
      <ul className='mt-2 space-y-1.5'>
        {rows.map((r) => (
          <li key={r.text} className='flex items-start gap-2 text-xs text-slate-600'>
            <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${r.tone}`} aria-hidden />
            {r.text}
          </li>
        ))}
      </ul>
      <label className='mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700'>
        <span className='relative mt-px grid h-4 w-4 shrink-0 place-items-center'>
          <input
            type='checkbox'
            aria-label='I agree to the cancellation policy'
            required
            checked={agreed}
            onChange={(e) => onAgree(e.target.checked)}
            className='peer h-4 w-4 cursor-pointer appearance-none rounded border border-slate-300 bg-white checked:border-primaryColor checked:bg-primaryColor focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaryColor'
          />
          <Check size={12} strokeWidth={3} className='pointer-events-none absolute text-white opacity-0 peer-checked:opacity-100' aria-hidden />
        </span>
        <span>
          I agree to the{' '}
          <Link href='/cancellation-policy' target='_blank' className='font-semibold text-primaryColor underline-offset-2 hover:underline'>
            cancellation policy
          </Link>
          .
        </span>
      </label>
    </motion.div>
  );
}
