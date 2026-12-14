'use client';

import { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { CalendarCheck2, Clock3, Stethoscope } from 'lucide-react';
import { clock, shortDay } from '@/utils/appointmentTime';

/**
 * The refund window: a track from booking to the appointment, split into the
 * full-refund zone and the late zone, with a pin for "now".
 *
 * - `live`: a real booking, the pin sits where the patient is right now.
 * - `demo`: the pin glides along the track on a loop, its label changing as
 *   it crosses each zone (the policy page and checkout).
 *
 * The zones aren't drawn to scale: the full-refund zone is usually days long
 * and the late zone one day, so both get readable widths and the real times
 * are written underneath.
 */

const FULL_WIDTH = 62; // % of the track for the full-refund zone

interface Props {
  mode: 'live' | 'demo';
  fullRefundHours: number;
  latePercent: number;
  /** live only */
  start?: string | Date | null;
  fullRefundUntil?: string | Date | null;
  now?: number;
  compact?: boolean;
}

const pinFor = (now: number, until: number, start: number) => {
  if (now >= start) return 100;
  if (now < until) {
    // Closer to the cutoff → further right; a week out sits near the left.
    const left = Math.min(Math.max(1 - (until - now) / (7 * 86_400_000), 0.06), 0.94);
    return left * FULL_WIDTH;
  }
  const f = (now - until) / Math.max(start - until, 1);
  return FULL_WIDTH + Math.min(Math.max(f, 0.04), 0.96) * (100 - FULL_WIDTH);
};

export function RefundWindow({ mode, fullRefundHours, latePercent, start, fullRefundUntil, now = Date.now(), compact = false }: Props) {
  const reduce = useReducedMotion();
  const startMs = start ? new Date(start).getTime() : null;
  const untilMs = fullRefundUntil ? new Date(fullRefundUntil).getTime() : startMs ? startMs - fullRefundHours * 3_600_000 : null;
  const livePos = mode === 'live' && startMs && untilMs ? pinFor(now, untilMs, startMs) : 20;

  const pos = useMotionValue(mode === 'demo' ? 8 : livePos);
  const left = useTransform(pos, (v) => `${v}%`);
  const [demoLabel, setDemoLabel] = useState('100% back');

  useEffect(() => {
    if (mode !== 'demo') {
      const c = animate(pos, livePos, { duration: reduce ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] });
      return () => c.stop();
    }
    if (reduce) {
      pos.set(30);
      return;
    }
    const c = animate(pos, [8, 55, 78, 96, 96, 8], { duration: 9, times: [0, 0.35, 0.55, 0.75, 0.9, 1], ease: 'easeInOut', repeat: Infinity });
    const unsub = pos.on('change', (v) => setDemoLabel(v < FULL_WIDTH ? '100% back' : v < 99 ? `${latePercent}% back` : 'Started'));
    return () => {
      c.stop();
      unsub();
    };
  }, [mode, livePos, pos, reduce, latePercent]);

  const zone = mode === 'demo' ? null : startMs && now >= startMs ? 'started' : untilMs && now < untilMs ? 'full' : 'late';
  const label = mode === 'demo' ? demoLabel : zone === 'full' ? 'You are here · 100% back' : zone === 'late' ? `You are here · ${latePercent}% back` : 'Started';

  return (
    <div className={compact ? '' : 'pt-9'} aria-hidden={mode === 'demo'}>
      <div className={`relative ${compact ? 'mt-8' : ''}`}>
        {/* Track */}
        <div className='flex h-3 overflow-hidden rounded-full ring-1 ring-black/5'>
          <div className='h-full bg-gradient-to-r from-primary-300 to-primary-500' style={{ width: `${FULL_WIDTH}%` }} />
          <div
            className='h-full flex-1'
            style={{
              backgroundColor: '#fcd34d',
              // Magic UI "Striped Pattern", as a CSS gradient: the late zone.
              backgroundImage: 'repeating-linear-gradient(-45deg, rgba(255,255,255,.55) 0 4px, transparent 4px 9px)',
            }}
          />
        </div>
        {/* Start flag */}
        <div className='absolute -right-1 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-headingColor text-white shadow'>
          <Stethoscope size={13} />
        </div>
        {/* Pin */}
        <motion.div className='absolute top-1/2 -translate-x-1/2' style={{ left }}>
          <div className='relative -translate-y-1/2'>
            <span className='absolute -inset-1.5 animate-ping rounded-full bg-primaryColor/30 motion-reduce:hidden' />
            <span className='relative block h-4 w-4 rounded-full border-[3px] border-white bg-primaryColor shadow-md' />
          </div>
          <span
            className={`absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
              (mode === 'demo' ? demoLabel.startsWith('100') : zone === 'full')
                ? 'bg-primaryColor text-white'
                : (mode === 'demo' ? demoLabel === 'Started' : zone === 'started')
                  ? 'bg-slate-700 text-white'
                  : 'bg-amber-400 text-amber-950'
            }`}
          >
            {label}
          </span>
        </motion.div>
      </div>

      {/* Legend */}
      <div className='mt-3 grid grid-cols-[62fr_38fr] gap-2 text-[11px] leading-tight'>
        <div className='flex items-start gap-1.5 text-slate-600'>
          <CalendarCheck2 size={13} className='mt-px shrink-0 text-primaryColor' />
          <span>
            <span className='font-semibold text-headingColor'>Full refund</span>
            <br />
            {mode === 'live' && untilMs ? `until ${shortDay(new Date(untilMs))}, ${clock(new Date(untilMs))}` : `${fullRefundHours}+ hours before`}
          </span>
        </div>
        <div className='flex items-start gap-1.5 text-slate-600'>
          <Clock3 size={13} className='mt-px shrink-0 text-amber-500' />
          <span>
            <span className='font-semibold text-headingColor'>{latePercent}% back</span>
            <br />
            {mode === 'live' && startMs ? `until ${clock(new Date(startMs))}` : `last ${fullRefundHours} hours`}
          </span>
        </div>
      </div>
    </div>
  );
}
