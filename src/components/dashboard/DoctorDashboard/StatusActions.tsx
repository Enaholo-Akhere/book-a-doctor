'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, RotateCcw, X } from 'lucide-react';
import Dialog from '@/components/Scheduling/Dialog';
import toast from 'react-hot-toast';
import { appointments } from '@/types/doctors.ds';
import { useUpdateBookingStatus } from '@/Hook/useDoctors';
import { queryClient } from '@/library/provider/reactQuery';
import { QUERY_KEYS } from '@/constants/queryKeys';
import { handleAxiosError } from '@/utils/axiosError';
import { appointmentPhase, clock, shortDay } from '@/utils/appointmentTime';

/**
 * Confirm / decline a pending booking in one tap; for a confirmed upcoming
 * appointment, cancel it (frees the time, emails the patient and refunds
 * them in full). Cancelling asks first, saying the patient will be refunded.
 */
const StatusActions = ({ appointment, compact = false }: { appointment: appointments; compact?: boolean }) => {
  const { mutate, isPending, variables } = useUpdateBookingStatus();
  const [confirming, setConfirming] = useState(false);
  const phase = appointmentPhase(appointment);
  const cancellable = appointment.status === 'approved' && ['upcoming', 'soon', 'unscheduled'].includes(phase);

  if (appointment.status !== 'pending' && !cancellable) return null;

  const who = appointment.user?.name ?? 'this patient';
  const when = appointment.appointmentStart ? ` on ${shortDay(appointment.appointmentStart)} at ${clock(appointment.appointmentStart)}` : '';

  const update = (status: 'approved' | 'cancelled') => {
    mutate(
      { bookingId: appointment._id, status },
      {
        onSuccess: (res) => {
          setConfirming(false);
          toast.success(res?.message ?? 'Appointment updated');
          queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.DOCTOR_ME] });
        },
        onError: (err) => toast.error(handleAxiosError(err)),
      }
    );
  };

  const dialog = (
    <Dialog
      open={confirming}
      onClose={() => setConfirming(false)}
      title={cancellable ? 'Cancel this appointment?' : `Decline ${who}’s booking?`}
      description={cancellable ? `With ${who}${when}.` : undefined}
    >
      <div className='flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900'>
        <RotateCcw size={18} className='mt-0.5 shrink-0' aria-hidden />
        <p>
          <span className='font-semibold'>{who} will get a full refund automatically</span>, and this consultation won’t earn you anything. They’ll be told by
          email and the time goes back on your calendar.
        </p>
      </div>
      <p className='mt-3 text-xs text-slate-500'>
        Patients rely on the times they book. Please cancel only when you must.{' '}
        <Link href='/cancellation-policy?for=doctors' target='_blank' className='font-medium text-primaryColor hover:underline'>
          Cancellation policy
        </Link>
      </p>
      <div className='mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        <button type='button' onClick={() => setConfirming(false)} className='cursor-pointer rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100'>
          Keep it
        </button>
        <button
          type='button'
          disabled={isPending}
          onClick={() => update('cancelled')}
          className='cursor-pointer rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60'
        >
          {isPending ? 'Working…' : cancellable ? 'Cancel and refund patient' : 'Decline and refund patient'}
        </button>
      </div>
    </Dialog>
  );

  const busy = (s: string) => isPending && variables?.status === s;
  const base = `inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
    compact ? 'h-9 px-3' : 'px-3.5 py-2'
  }`;

  if (cancellable) {
    return (
      <div className='flex gap-2' onClick={(e) => e.stopPropagation()}>
        <button
          type='button'
          disabled={isPending}
          onClick={() => setConfirming(true)}
          aria-label='Cancel appointment'
          className={`${base} border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
        >
          <X size={15} /> {compact ? '' : busy('cancelled') ? 'Cancelling…' : 'Cancel'}
        </button>
        {dialog}
      </div>
    );
  }

  return (
    <div className='flex gap-2' onClick={(e) => e.stopPropagation()}>
      <button
        type='button'
        disabled={isPending}
        onClick={() => update('approved')}
        className={`${base} bg-primaryColor text-white hover:bg-primaryColor2`}
      >
        <Check size={15} /> {busy('approved') ? 'Confirming…' : 'Confirm'}
      </button>
      <button
        type='button'
        disabled={isPending}
        onClick={() => setConfirming(true)}
        aria-label='Decline booking'
        className={`${base} border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
      >
        <X size={15} /> {compact ? '' : busy('cancelled') ? 'Declining…' : 'Decline'}
      </button>
      {dialog}
    </div>
  );
};

export default StatusActions;
