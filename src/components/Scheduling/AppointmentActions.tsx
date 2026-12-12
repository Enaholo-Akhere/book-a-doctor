'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, CalendarPlus, CalendarX, ChevronDown, Download } from 'lucide-react';
import { appointments } from '@/types/doctors.ds';
import Dialog from './Dialog';
import SlotPicker from './SlotPicker';
import { useCancelAppointment, useChangePolicy, useReschedule } from '@/Hook/useSchedule';
import { downloadCalendarFile, getGoogleCalendarUrl, type Slot } from '@/services/schedule.service';
import { handleAxiosError } from '@/utils/axiosError';
import { canChange, CHANGE_CUTOFF_HOURS, clock, longDay, timeRange } from '@/utils/appointmentTime';

const btn =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

/** Reschedule / Cancel / Add to calendar for one of the patient's appointments. */
const AppointmentActions = ({ appointment, layout = 'row' }: { appointment: appointments; layout?: 'row' | 'stack' }) => {
  const { phase, canReschedule, canCancel } = canChange(appointment);
  const [mode, setMode] = useState<'reschedule' | 'cancel' | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const scheduled = Boolean(appointment.appointmentStart) && !appointment.needsReschedule;
  const showCalendar = scheduled && phase !== 'cancelled' && phase !== 'past' && phase !== 'unpaid';

  if (phase === 'cancelled' || phase === 'unpaid' || phase === 'past') return null;

  const addToGoogle = async () => {
    setCalendarOpen(false);
    // Open the tab synchronously (popup blockers), then point it at the link.
    const win = window.open('about:blank', '_blank');
    if (win) win.opener = null;
    try {
      const url = await getGoogleCalendarUrl(appointment._id);
      if (win) win.location.href = url;
      else window.location.href = url;
    } catch (e) {
      win?.close();
      toast.error(handleAxiosError(e));
    }
  };
  const downloadIcs = async () => {
    setCalendarOpen(false);
    try {
      await downloadCalendarFile(appointment._id);
    } catch (e) {
      toast.error(handleAxiosError(e));
    }
  };

  return (
    <div className={layout === 'stack' ? 'grid gap-2' : 'flex flex-wrap gap-2'} onClick={(e) => e.stopPropagation()}>
      {phase === 'unscheduled' ? (
        <button type='button' onClick={() => setMode('reschedule')} className={`${btn} bg-primaryColor text-white hover:bg-primaryColor2`}>
          <CalendarClock size={15} /> Pick a time
        </button>
      ) : (
        <button
          type='button'
          onClick={() => setMode('reschedule')}
          disabled={!canReschedule}
          title={!canReschedule ? `Changes are possible up to ${CHANGE_CUTOFF_HOURS} hours before` : undefined}
          className={`${btn} border border-slate-200 bg-white text-slate-700 hover:border-primaryColor/50 hover:text-primaryColor`}
        >
          <CalendarClock size={15} /> Reschedule
        </button>
      )}

      {showCalendar && (
        <div className='relative'>
          <button
            type='button'
            aria-haspopup='menu'
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((o) => !o)}
            className={`${btn} w-full border border-slate-200 bg-white text-slate-700 hover:border-primaryColor/50 hover:text-primaryColor`}
          >
            <CalendarPlus size={15} /> Add to calendar <ChevronDown size={14} />
          </button>
          {calendarOpen && (
            <div role='menu' className='absolute left-0 z-40 mt-1 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg'>
              <button role='menuitem' type='button' onClick={addToGoogle} className='flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50'>
                <CalendarPlus size={15} className='text-primaryColor' /> Google Calendar
              </button>
              <button role='menuitem' type='button' onClick={downloadIcs} className='flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50'>
                <Download size={15} className='text-primaryColor' /> Apple / Outlook (.ics)
              </button>
            </div>
          )}
        </div>
      )}

      {canCancel && (
        <button
          type='button'
          onClick={() => setMode('cancel')}
          className={`${btn} border border-transparent text-slate-500 hover:border-red-100 hover:bg-red-50 hover:text-red-600`}
        >
          <CalendarX size={15} /> Cancel
        </button>
      )}

      <RescheduleDialog appointment={appointment} open={mode === 'reschedule'} onClose={() => setMode(null)} />
      <CancelDialog appointment={appointment} open={mode === 'cancel'} onClose={() => setMode(null)} />
    </div>
  );
};

const RescheduleDialog = ({ appointment, open, onClose }: { appointment: appointments; open: boolean; onClose: () => void }) => {
  const [slot, setSlot] = useState<Slot | null>(null);
  const { mutate, isPending } = useReschedule(appointment.doctor?._id);
  const { data: policy } = useChangePolicy(appointment._id, open);
  const firstTime = !appointment.appointmentStart || appointment.needsReschedule;
  const blocked = policy && !policy.canReschedule;

  const submit = () => {
    if (!slot) return;
    mutate(
      { bookingId: appointment._id, start: slot.start },
      {
        onSuccess: (res) => {
          toast.success(firstTime ? 'Appointment scheduled' : res.message ?? 'Appointment moved');
          setSlot(null);
          onClose();
        },
        onError: (e) => {
          setSlot(null);
          toast.error(handleAxiosError(e));
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title={firstTime ? 'Choose your appointment time' : 'Reschedule appointment'}
      description={
        firstTime
          ? `Pick a time with Dr. ${appointment.doctor?.name}.`
          : `Currently ${appointment.appointmentStart ? timeRange(appointment.appointmentStart, appointment.appointmentEnd) : ''}. Pick a new time with Dr. ${appointment.doctor?.name}.`
      }
    >
      {blocked ? (
        <p className='rounded-xl bg-amber-50 p-4 text-sm text-amber-800'>{policy.reason}</p>
      ) : (
        <>
          <SlotPicker doctorId={appointment.doctor?._id} doctorName={appointment.doctor?.name} value={slot} onChange={setSlot} />
          <div className='mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between'>
            <p className='text-xs text-slate-500'>
              {firstTime
                ? 'No extra charge.'
                : `Free. You can move an appointment up to 2 times, and up to ${CHANGE_CUTOFF_HOURS} hours before it starts.`}
            </p>
            <button
              type='button'
              disabled={!slot || isPending}
              onClick={submit}
              className={`${btn} bg-primaryColor px-4 py-2.5 text-white hover:bg-primaryColor2`}
            >
              {isPending ? 'Saving…' : slot ? `Confirm ${clock(slot.start)}, ${longDay(slot.start).split(',')[0]}` : 'Choose a time'}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
};

const REASONS = ['I feel better', "The time doesn't work for me", "I'm seeing another doctor", 'Other'];

const CancelDialog = ({ appointment, open, onClose }: { appointment: appointments; open: boolean; onClose: () => void }) => {
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const { mutate, isPending } = useCancelAppointment(appointment.doctor?._id);

  const submit = () => {
    mutate(
      { bookingId: appointment._id, reason: reason === 'Other' ? other : reason },
      {
        onSuccess: () => {
          toast.success('Appointment cancelled');
          onClose();
        },
        onError: (e) => toast.error(handleAxiosError(e)),
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title='Cancel appointment?'
      description={
        appointment.appointmentStart && !appointment.needsReschedule
          ? `With Dr. ${appointment.doctor?.name}, ${timeRange(appointment.appointmentStart, appointment.appointmentEnd)}.`
          : `With Dr. ${appointment.doctor?.name}.`
      }
    >
      <fieldset className='space-y-2'>
        <legend className='mb-2 text-sm font-medium text-headingColor'>Reason (optional)</legend>
        {REASONS.map((r) => (
          <label key={r} className='flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm has-[:checked]:border-primaryColor has-[:checked]:bg-primaryColor/5'>
            <input type='radio' name='cancel-reason' value={r} checked={reason === r} onChange={() => setReason(r)} className='accent-primaryColor' />
            {r}
          </label>
        ))}
        {reason === 'Other' && (
          <textarea
            value={other}
            onChange={(e) => setOther(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder='Tell us a little more (optional)'
            className='w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primaryColor'
          />
        )}
      </fieldset>
      <p className='mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600'>
        The time will be released for other patients and your doctor will be told. If you paid, our support team will contact you about a
        refund.
      </p>
      <div className='mt-5 flex justify-end gap-2'>
        <button type='button' onClick={onClose} className={`${btn} text-slate-600 hover:bg-slate-100`}>
          Keep appointment
        </button>
        <button type='button' disabled={isPending} onClick={submit} className={`${btn} bg-red-600 text-white hover:bg-red-700`}>
          {isPending ? 'Cancelling…' : 'Cancel appointment'}
        </button>
      </div>
    </Dialog>
  );
};

export default AppointmentActions;
