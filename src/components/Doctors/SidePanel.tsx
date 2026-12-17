'use client';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, CalendarCheck2, Clock3, ShieldCheck } from 'lucide-react';
import { isAxiosError } from 'axios';
import { doctorsInterface } from '@/types/doctors.ds';
import Button from '../Button';
import { useBookingPaymentsStatus, useBookingsFlutterwave, useBookingsStripe } from '@/Hook/useBooking';
import { toast } from 'react-hot-toast';
import { handleAxiosError } from '@/utils/axiosError';
import { useAuthStore } from '@/store/authStore';
import { useRedirectToLogin } from '@/routes/redirect';
import Loading from '../Loader';
import { formatCurrency } from '@/utils/formartCurrency';
import { useAmount } from '@/Hook/useAmount';
import SlotPicker from '../Scheduling/SlotPicker';
import { browserTimeZone, type Slot } from '@/services/schedule.service';
import { queryClient } from '@/library/provider/reactQuery';
import { AVAILABILITY_KEY } from '@/Hook/useSchedule';
import { clock, longDay, zoneLabel } from '@/utils/appointmentTime';
import { POLICY_KEY, useCancellationPolicy } from '@/Hook/useRefunds';
import CheckoutPolicy from '../Refunds/CheckoutPolicy';

/** Keeps the chosen time across the login redirect. */
const storageKey = (doctorId: string) => `careconnect:slot:${doctorId}`;

const SidePanel = ({ data }: { data: doctorsInterface }) => {
  const { mutate, isPending: sIsPending } = useBookingsStripe();
  const { mutate: fMutate, isPending: fIsPending } = useBookingsFlutterwave();
  const geolocation = useAuthStore((state) => state.geolocation);
  const user = useAuthStore((state) => state.user);
  const redirectToLogin = useRedirectToLogin();
  // The final price from the server, in the visitor's currency.
  const { price, isLoading } = useAmount(data.ticketPrice);
  const [slot, setSlotState] = useState<Slot | null>(null);
  const [agreed, setAgreed] = useState(false);
  const { data: policy } = useCancellationPolicy();
  // Booking payments can be paused on the server while CareConnect isn't open yet.
  const { data: payments } = useBookingPaymentsStatus();
  const paused = payments?.paused === true;

  const isPending = sIsPending || fIsPending;
  const isDoctorViewer = user?.role === 'doctor' || user?.role === 'admin';

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey(data._id));
      if (saved) setSlotState(JSON.parse(saved));
    } catch {
      /* private mode: ignore */
    }
  }, [data._id]);

  const setSlot = useCallback(
    (s: Slot | null) => {
      setSlotState(s);
      try {
        if (s) sessionStorage.setItem(storageKey(data._id), JSON.stringify(s));
        else sessionStorage.removeItem(storageKey(data._id));
      } catch {
        /* ignore */
      }
    },
    [data._id]
  );

  const onBookingError = (error: unknown) => {
    // 409: someone else took the time while this patient was deciding.
    if (isAxiosError(error) && error.response?.status === 409) {
      const msg = String(error.response?.data?.message ?? '');
      if (/policy/i.test(msg)) {
        // The cancellation policy changed since the page loaded: show the new one and ask again.
        setAgreed(false);
        queryClient.invalidateQueries({ queryKey: [POLICY_KEY] });
      } else {
        setSlot(null);
        queryClient.invalidateQueries({ queryKey: [AVAILABILITY_KEY, data._id] });
      }
    }
    toast.error(handleAxiosError(error));
  };

  const goTo = (url?: string) => {
    if (!url) return toast.error('Failed to create booking session.');
    try {
      sessionStorage.removeItem(storageKey(data._id));
    } catch {
      /* ignore */
    }
    window.location.href = url;
  };

  const book = () => {
    if (paused) return toast.error(payments?.message ?? 'Online booking is paused for now.');
    if (!slot) return toast.error('Please choose a time first');
    if (!user) return redirectToLogin();
    if (!policy) return toast.error('Loading the cancellation policy, please try again');
    if (!agreed) return toast.error('Please agree to the cancellation policy to continue');
    const timezone = browserTimeZone();
    // The server works out and charges the price; the browser never sends an amount.
    const body = { doctorId: data._id, start: slot.start, timezone, policyVersion: policy.version };
    if (geolocation?.provider === 'stp') {
      mutate(body, { onSuccess: (res) => goTo(res?.url), onError: onBookingError });
    } else {
      fMutate(body, { onSuccess: (resp) => goTo(resp?.data?.link), onError: onBookingError });
    }
  };

  return (
    <>
      {isLoading && <Loading />}
      {!isLoading && geolocation && (
        <div className='rounded-2xl border border-slate-100 bg-white p-4 shadow-xl lg:p-5'>
          <div className='flex items-center justify-between'>
            <p className='text__para mt-0 font-semibold'>Consultation fee</p>
            <span className='text-[16px] font-bold leading-7 text-headingColor lg:text-[22px] lg:leading-8'>
              {formatCurrency(price, geolocation.currency)}
            </span>
          </div>

          <div className='mt-5 border-t border-slate-100 pt-5'>
            <p className='mb-3 flex items-center gap-2 font-semibold text-headingColor'>
              <CalendarCheck2 size={18} className='text-primaryColor' aria-hidden /> Choose a time
            </p>
            <SlotPicker doctorId={data._id} doctorName={data.name} value={slot} onChange={setSlot} compact />
          </div>

          <AnimatePresence>
            {slot && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className='overflow-hidden'
              >
                <div className='mt-5 rounded-xl border border-primaryColor/20 bg-primaryColor/5 p-4'>
                  <p className='text-[11px] font-semibold uppercase tracking-wider text-primaryColor'>Your appointment</p>
                  <p className='mt-1 font-semibold text-headingColor'>{longDay(slot.start)}</p>
                  <p className='text-sm text-slate-600'>
                    {clock(slot.start)} – {clock(slot.end)} ({zoneLabel(browserTimeZone(), new Date(slot.start))})
                  </p>
                  <ul className='mt-3 space-y-1 text-xs text-slate-500'>
                    <li className='flex items-center gap-1.5'>
                      <ShieldCheck size={13} className='text-primaryColor' aria-hidden /> Held for you for 30 minutes while you pay
                    </li>
                    <li className='flex items-center gap-1.5'>
                      <BellRing size={13} className='text-primaryColor' aria-hidden /> Reminders 24 hours and 1 hour before
                    </li>
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {paused && (
            <p role='status' className='mt-5 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'>
              <Clock3 size={16} className='mt-0.5 shrink-0' aria-hidden />
              {payments?.message}
            </p>
          )}

          {slot && policy && !isDoctorViewer && !paused && (
            <CheckoutPolicy policy={policy} slotStart={slot.start} agreed={agreed} onAgree={setAgreed} />
          )}

          <Button
            title={paused ? 'Booking opens soon' : isPending ? 'Processing...' : slot ? `Book ${clock(slot.start)} appointment` : 'Choose a time to book'}
            classNameProps='btn mt-5 w-full rounded-md px-2 py-4'
            onClick={book}
            bgColor={paused || isPending || !slot || isDoctorViewer || !agreed ? 'bg-slate-400' : 'bg-primaryColor'}
            disabled={paused || isPending || !slot || isDoctorViewer || !agreed}
          />
          <p className='mt-2 text-center text-[11px] text-slate-400'>
            {isDoctorViewer
              ? 'Sign in as a patient to book.'
              : policy
                ? `Free to move up to ${policy.rescheduleCutoffHours} hours before. Full refund if you cancel ${policy.fullRefundHours}+ hours before.`
                : ''}
          </p>
        </div>
      )}
    </>
  );
};
export default SidePanel;
