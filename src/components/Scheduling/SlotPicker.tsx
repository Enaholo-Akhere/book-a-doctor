'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarX2, ChevronLeft, ChevronRight, Globe, Moon, Sun, Sunrise } from 'lucide-react';
import { MagicCard } from '@/components/ui/magic/MagicCard';
import { BorderBeam } from '@/components/ui/magic/BorderBeam';
import { useAvailability } from '@/Hook/useSchedule';
import type { Slot } from '@/services/schedule.service';
import { browserTimeZone } from '@/services/schedule.service';
import { clock, dayPart, DayPart, groupSlotsByDay, longDay, zoneLabel } from '@/utils/appointmentTime';

const PART_ICON: Record<DayPart, typeof Sun> = { Morning: Sunrise, Afternoon: Sun, Evening: Moon };

interface SlotPickerProps {
  doctorId: string;
  doctorName?: string;
  value: Slot | null;
  onChange: (slot: Slot | null) => void;
  /** Compact layout for the narrow booking side panel. */
  compact?: boolean;
}

/**
 * Date strip + time slots, in the patient's own time zone. Availability
 * comes from the server (doctor's weekly hours minus booked/held times) and
 * refreshes every minute; a chosen slot that disappears is cleared.
 */
const SlotPicker = ({ doctorId, doctorName, value, onChange, compact = false }: SlotPickerProps) => {
  const { data, isLoading, isError, refetch, isFetching } = useAvailability(doctorId);
  const viewerZone = useMemo(() => browserTimeZone(), []);
  const days = useMemo(() => (data ? groupSlotsByDay(data.slots, data.horizonDays) : []), [data]);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  // Start on the chosen slot's day, else the first day with free times. Also move
  // on if the shown day has just lost its last free time.
  useEffect(() => {
    if (!days.length) return;
    const current = days.find((d) => d.key === dayKey);
    if (current && current.slots.length) return;
    const fromValue = value && days.find((d) => d.slots.some((s) => s.start === value.start));
    setDayKey((fromValue ?? days.find((d) => d.slots.length) ?? days[0]).key);
  }, [days, dayKey, value]);

  // Keep the chosen day visible in the strip.
  useEffect(() => {
    if (!dayKey) return;
    stripRef.current?.querySelector<HTMLElement>(`[data-day="${dayKey}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [dayKey]);

  // A refetch can remove the chosen time (someone else booked it).
  useEffect(() => {
    if (value && data && !data.slots.some((s) => s.start === value.start)) onChange(null);
  }, [data, value, onChange]);

  const day = days.find((d) => d.key === dayKey);
  const grouped = useMemo(() => {
    const g: Partial<Record<DayPart, Slot[]>> = {};
    for (const s of day?.slots ?? []) (g[dayPart(s.start)] ??= []).push(s);
    return (['Morning', 'Afternoon', 'Evening'] as DayPart[]).filter((p) => g[p]?.length).map((p) => ({ part: p, slots: g[p]! }));
  }, [day]);

  const scroll = (dir: 1 | -1) => stripRef.current?.scrollBy({ left: dir * (compact ? 220 : 320), behavior: 'smooth' });

  if (isLoading) {
    return (
      <div aria-busy className='space-y-3'>
        <div className='flex gap-2 overflow-hidden'>
          {Array.from({ length: compact ? 4 : 6 }).map((_, i) => (
            <div key={i} className='h-[76px] w-[64px] shrink-0 animate-pulse rounded-xl bg-slate-100' />
          ))}
        </div>
        <div className='grid grid-cols-3 gap-2'>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className='h-10 animate-pulse rounded-lg bg-slate-100' />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className='rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700'>
        We couldn&apos;t load available times.{' '}
        <button type='button' onClick={() => refetch()} className='cursor-pointer font-semibold underline'>
          Try again
        </button>
      </div>
    );
  }

  const hasAny = data.slots.length > 0;
  const doctorZoneDiffers = data.timezone !== viewerZone;

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500'>
        <span className='inline-flex items-center gap-1.5'>
          <Globe size={13} aria-hidden /> Times in your time zone ({zoneLabel(viewerZone)})
        </span>
        <span>{data.slotMinutes}-minute consultation</span>
      </div>

      {!hasAny ? (
        <div className='flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center'>
          <CalendarX2 className='text-slate-400' size={26} aria-hidden />
          <p className='text-sm font-semibold text-headingColor'>No times available</p>
          <p className='max-w-xs text-xs text-slate-500'>
            {doctorName ? `Dr. ${doctorName}` : 'This doctor'} has no open times in the next {data.horizonDays} days. Please check back
            soon or choose another doctor.
          </p>
        </div>
      ) : (
        <>
          {/* Date strip */}
          <div className='relative'>
            <button
              type='button'
              aria-label='Earlier dates'
              onClick={() => scroll(-1)}
              className='absolute -left-2 top-1/2 z-30 hidden -translate-y-1/2 cursor-pointer rounded-full border border-slate-200 bg-white p-1 shadow-sm hover:bg-slate-50 sm:block'
            >
              <ChevronLeft size={16} />
            </button>
            <div
              ref={stripRef}
              role='listbox'
              aria-label='Choose a date'
              className='flex snap-x gap-2 overflow-x-auto scroll-smooth px-0.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            >
              {days.map((d) => {
                const selected = d.key === dayKey;
                const empty = d.slots.length === 0;
                return (
                  <button
                    key={d.key}
                    data-day={d.key}
                    type='button'
                    role='option'
                    aria-selected={selected}
                    disabled={empty}
                    onClick={() => setDayKey(d.key)}
                    aria-label={`${longDay(d.date)}${empty ? ', no times' : `, ${d.slots.length} times`}`}
                    className='shrink-0 snap-start cursor-pointer rounded-xl disabled:cursor-not-allowed'
                  >
                    <MagicCard
                      className={`w-[64px] rounded-xl transition-colors ${selected ? '!border-primaryColor' : ''}`}
                      background={selected ? '#0c8075' : empty ? '#f8fafc' : '#ffffff'}
                      borderColor={selected ? '#0c8075' : '#e2e8f0'}
                      gradientColor={selected ? 'rgba(255,255,255,0.12)' : 'rgba(12,128,117,0.10)'}
                    >
                      <div className={`flex flex-col items-center py-2 ${selected ? 'text-white' : empty ? 'text-slate-300' : 'text-headingColor'}`}>
                        <span className={`text-[11px] font-medium uppercase tracking-wide ${selected ? 'text-white/80' : empty ? '' : 'text-slate-500'}`}>
                          {d.date.toLocaleDateString(undefined, { weekday: 'short' })}
                        </span>
                        <span className='text-lg font-bold leading-6'>{d.date.getDate()}</span>
                        <span className={`text-[10px] ${selected ? 'text-white/80' : empty ? '' : 'text-primaryColor'}`}>
                          {empty ? d.date.toLocaleDateString(undefined, { month: 'short' }) : `${d.slots.length} free`}
                        </span>
                      </div>
                    </MagicCard>
                  </button>
                );
              })}
            </div>
            <button
              type='button'
              aria-label='Later dates'
              onClick={() => scroll(1)}
              className='absolute -right-2 top-1/2 z-30 hidden -translate-y-1/2 cursor-pointer rounded-full border border-slate-200 bg-white p-1 shadow-sm hover:bg-slate-50 sm:block'
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Times for the chosen day */}
          <AnimatePresence mode='wait'>
            <motion.div
              key={dayKey ?? 'none'}
              initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -4, filter: 'blur(4px)' }}
              transition={{ duration: 0.2 }}
              className='space-y-3'
            >
              {day && <p className='text-sm font-semibold text-headingColor'>{longDay(day.date)}</p>}
              {grouped.map(({ part, slots }) => {
                const Icon = PART_ICON[part];
                return (
                  <div key={part}>
                    <p className='mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500'>
                      <Icon size={13} aria-hidden /> {part}
                    </p>
                    <div role='radiogroup' aria-label={`${part} times`} className={`grid gap-2 ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'}`}>
                      {slots.map((s) => {
                        const selected = value?.start === s.start;
                        return (
                          <motion.button
                            key={s.start}
                            type='button'
                            role='radio'
                            aria-checked={selected}
                            onClick={() => onChange(selected ? null : s)}
                            whileTap={{ scale: 0.96 }}
                            className={`relative cursor-pointer rounded-lg border px-2 py-2 text-sm font-semibold tabular-nums transition-colors ${
                              selected
                                ? 'border-primaryColor bg-primaryColor/10 text-primaryColor'
                                : 'border-slate-200 bg-white text-headingColor hover:border-primaryColor/60 hover:bg-primaryColor/5'
                            }`}
                          >
                            {clock(s.start)}
                            {selected && <BorderBeam size={36} duration={3} borderWidth={2} />}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </>
      )}

      {doctorZoneDiffers && (
        <p className='text-[11px] text-slate-400'>
          The doctor works in {data.timezone.replace(/_/g, ' ')}; times are converted for you.
          {isFetching ? ' Updating…' : ''}
        </p>
      )}
    </div>
  );
};

export default SlotPicker;
