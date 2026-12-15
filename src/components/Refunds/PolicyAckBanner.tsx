'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ScrollText } from 'lucide-react';
import { useCancellationPolicy, useDoctorPolicy } from '@/Hook/useRefunds';
import { acknowledgePolicy, ordinal } from '@/services/payout.service';
import { handleAxiosError } from '@/utils/axiosError';
import { AnimatedShinyText } from '@/components/ui/magic/AnimatedShinyText';

/**
 * Shown to a doctor until they've read the current cancellation and payout
 * policy: once on signup, and again whenever the policy version changes.
 */
export default function PolicyAckBanner({ acknowledgedVersion, onDone }: { acknowledgedVersion?: string; onDone?: () => void }) {
  const { data: policy } = useCancellationPolicy();
  const { data: doctor } = useDoctorPolicy();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const show = Boolean(policy && doctor) && !done && acknowledgedVersion !== policy?.version;
  const updated = Boolean(acknowledgedVersion);

  const ack = async () => {
    if (!policy) return;
    setBusy(true);
    try {
      await acknowledgePolicy(policy.version);
      setDone(true);
      onDone?.();
    } catch (e) {
      toast.error(handleAxiosError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {show && policy && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className='overflow-hidden'>
          <div className='mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-primary-200 bg-primary-50/70 p-4 text-sm text-primary-900'>
            <span className='grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-primaryColor shadow-sm'>
              <ScrollText size={17} aria-hidden />
            </span>
            <div className='min-w-0 flex-1'>
              <p className='font-semibold'>
                <AnimatedShinyText>{updated ? 'Our cancellation policy has changed' : 'How cancellations and payouts work'}</AnimatedShinyText>
              </p>
              <p className='mt-0.5 text-primary-900/80'>
                Paid on the {ordinal(doctor!.payoutDay)} monthly · {doctor!.doctorSharePercent}% to you after processing fees · patients refunded in full if you cancel.
              </p>
            </div>
            <div className='flex items-center gap-2'>
              <Link href='/cancellation-policy?for=doctors' target='_blank' className='inline-flex items-center gap-1 rounded-lg px-3 py-2 font-semibold text-primary-800 hover:bg-white'>
                Read it <ArrowUpRight size={14} />
              </Link>
              <button type='button' disabled={busy} onClick={ack} className='cursor-pointer rounded-lg bg-primaryColor px-3.5 py-2 font-semibold text-white hover:bg-primaryColor2 disabled:opacity-60'>
                {busy ? 'Saving…' : 'Got it'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
