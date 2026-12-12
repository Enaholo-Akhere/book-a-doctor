import { Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { appointments } from '@/types/doctors.ds';
import { useUpdateBookingStatus } from '@/Hook/useDoctors';
import { queryClient } from '@/library/provider/reactQuery';
import { QUERY_KEYS } from '@/constants/queryKeys';
import { handleAxiosError } from '@/utils/axiosError';
import { appointmentPhase, clock, shortDay } from '@/utils/appointmentTime';

/**
 * Confirm / decline a pending booking in one tap; for a confirmed upcoming
 * appointment, cancel it (frees the time and emails the patient).
 */
const StatusActions = ({ appointment, compact = false }: { appointment: appointments; compact?: boolean }) => {
  const { mutate, isPending, variables } = useUpdateBookingStatus();
  const phase = appointmentPhase(appointment);
  const cancellable = appointment.status === 'approved' && ['upcoming', 'soon', 'unscheduled'].includes(phase);

  if (appointment.status !== 'pending' && !cancellable) return null;

  const update = (status: 'approved' | 'cancelled') => {
    const who = appointment.user?.name ?? 'this patient';
    const when = appointment.appointmentStart ? ` on ${shortDay(appointment.appointmentStart)} at ${clock(appointment.appointmentStart)}` : '';
    const question = cancellable
      ? `Cancel your appointment with ${who}${when}? The patient will be notified by email and the time will be freed.`
      : `Decline ${who}'s booking?`;
    if (status === 'cancelled' && !window.confirm(question)) return;
    mutate(
      { bookingId: appointment._id, status },
      {
        onSuccess: (res) => {
          toast.success(res?.message ?? 'Appointment updated');
          queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.DOCTOR_ME] });
        },
        onError: (err) => toast.error(handleAxiosError(err)),
      }
    );
  };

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
          onClick={() => update('cancelled')}
          aria-label='Cancel appointment'
          className={`${base} border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
        >
          <X size={15} /> {compact ? '' : busy('cancelled') ? 'Cancelling…' : 'Cancel'}
        </button>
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
        onClick={() => update('cancelled')}
        aria-label='Decline booking'
        className={`${base} border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
      >
        <X size={15} /> {compact ? '' : busy('cancelled') ? 'Declining…' : 'Decline'}
      </button>
    </div>
  );
};

export default StatusActions;
