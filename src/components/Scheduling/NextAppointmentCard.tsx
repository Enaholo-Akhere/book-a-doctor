'use client';

import { useEffect, useState } from 'react';
import { BellRing, CalendarCheck, CheckCircle2, Clock, MessageCircle, Video } from 'lucide-react';
import { appointments } from '@/types/doctors.ds';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { AnimatedList } from '@/components/ui/magic/AnimatedList';
import AppointmentActions from './AppointmentActions';
import { appointmentPhase, clock, longDay, relativeTime, zoneLabel } from '@/utils/appointmentTime';
import { browserTimeZone } from '@/services/schedule.service';
import { useChatUIStore } from '@/store/chatUIStore';

/** Re-render every 30 s so the countdown and "starts soon" state stay current. */
const useNow = (ms = 30_000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
};

/**
 * The patient's next appointment: a Border Beam card with the time, a live
 * countdown, the reminder timeline (Animated List) and actions.
 */
const NextAppointmentCard = ({ appointment }: { appointment: appointments }) => {
  const now = useNow();
  const openRoom = useChatUIStore((s) => s.openRoom);
  const start = appointment.appointmentStart!;
  const startMs = new Date(start).getTime();
  const phase = appointmentPhase(appointment, now);
  const live = phase === 'live';

  const steps = [
    { key: 'booked', label: 'Booked and paid', done: true, icon: CheckCircle2 },
    {
      key: 'day',
      label: '24-hour reminder',
      done: Boolean(appointment.reminders?.dayBeforeAt) || now >= startMs - 24 * 3_600_000,
      when: new Date(startMs - 24 * 3_600_000),
      icon: BellRing,
    },
    {
      key: 'hour',
      label: '1-hour reminder',
      done: Boolean(appointment.reminders?.hourBeforeAt) || now >= startMs - 3_600_000,
      when: new Date(startMs - 3_600_000),
      icon: BellRing,
    },
    { key: 'start', label: 'Consultation', done: live, when: new Date(startMs), icon: Video },
  ];

  return (
    <div className='relative overflow-hidden rounded-2xl border border-primaryColor/20 bg-gradient-to-br from-white to-primaryColor/[0.04] p-5 sm:p-6'>
      <BorderBeam size={90} duration={7} />
      <div className='flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between'>
        <div className='min-w-0'>
          <p className='inline-flex items-center gap-1.5 rounded-full bg-primaryColor/10 px-2.5 py-1 text-xs font-semibold text-primaryColor'>
            <CalendarCheck size={13} /> {live ? 'Happening now' : `Next appointment · ${relativeTime(start, now)}`}
          </p>
          <div className='mt-3 flex items-center gap-3'>
            <img src={appointment.doctor?.photo?.imageUrl} alt='' className='h-12 w-12 rounded-full object-cover ring-2 ring-white' />
            <div className='min-w-0'>
              <p className='truncate font-semibold text-headingColor'>Dr. {appointment.doctor?.name}</p>
              <p className='text-xs capitalize text-slate-500'>{appointment.doctor?.specialization}</p>
            </div>
          </div>
          <p className='mt-4 text-xl font-semibold text-headingColor sm:text-2xl'>{longDay(start)}</p>
          <p className='mt-0.5 inline-flex items-center gap-1.5 text-slate-600'>
            <Clock size={15} aria-hidden />
            {clock(start)}
            {appointment.appointmentEnd ? ` – ${clock(appointment.appointmentEnd)}` : ''} ({zoneLabel(browserTimeZone(), new Date(start))})
          </p>
          <div className='mt-4 flex flex-wrap gap-2'>
            {(live || phase === 'soon') && (
              <button
                type='button'
                onClick={() => openRoom?.(appointment.doctor?._id)}
                className='inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primaryColor px-3 py-2 text-sm font-semibold text-white hover:bg-primaryColor2'
              >
                <MessageCircle size={15} /> {live ? 'Join consultation' : 'Message doctor'}
              </button>
            )}
            <AppointmentActions appointment={appointment} />
          </div>
        </div>

        <div className='w-full shrink-0 lg:w-64'>
          <p className='mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400'>Reminders</p>
          <AnimatedList className='relative space-y-2 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-slate-200'>
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.key} className='relative flex items-center gap-3 rounded-xl border border-slate-100 bg-white/90 px-2 py-2 shadow-sm'>
                  <span
                    className={`relative z-10 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${
                      s.done ? 'bg-primaryColor text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Icon size={12} aria-hidden />
                  </span>
                  <div className='min-w-0'>
                    <p className={`text-sm font-medium ${s.done ? 'text-headingColor' : 'text-slate-500'}`}>{s.label}</p>
                    {s.when && (
                      <p className='text-[11px] text-slate-400'>
                        {s.done && s.key !== 'start' ? 'Sent' : `${longDay(s.when).split(',')[0]}, ${clock(s.when)}`}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </AnimatedList>
          <p className='mt-2 text-[11px] text-slate-400'>By email and, if enabled, notifications on this device.</p>
        </div>
      </div>
    </div>
  );
};

export default NextAppointmentCard;
