'use client';

import { useEffect, useId, useState, type RefObject } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Animated Beam" (magicui.design/r/animated-beam): a
 * beam of light travels along a curved path between two elements inside a
 * relatively positioned container. Used to show a refund travelling from
 * CareConnect back to the patient's card. Respects "reduce motion".
 */
interface AnimatedBeamProps {
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  pathColor?: string;
  pathWidth?: number;
  pathOpacity?: number;
  gradientStartColor?: string;
  gradientStopColor?: string;
  /** Stop after one pass (e.g. once the refund has arrived). */
  once?: boolean;
  className?: string;
}

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  duration = 3,
  delay = 0,
  pathColor = '#94a3b8',
  pathWidth = 2,
  pathOpacity = 0.25,
  gradientStartColor = '#14b8a6',
  gradientStopColor = '#0ea5e9',
  once = false,
  className,
}: AnimatedBeamProps) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const [d, setD] = useState('');
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const update = () => {
      const c = containerRef.current;
      const a = fromRef.current;
      const b = toRef.current;
      if (!c || !a || !b) return;
      const rc = c.getBoundingClientRect();
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      setSize({ width: rc.width, height: rc.height });
      const sx = ra.left - rc.left + ra.width / 2;
      const sy = ra.top - rc.top + ra.height / 2;
      const ex = rb.left - rc.left + rb.width / 2;
      const ey = rb.top - rc.top + rb.height / 2;
      setD(`M ${sx},${sy} Q ${(sx + ex) / 2},${sy - curvature} ${ex},${ey}`);
    };
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    update();
    return () => ro.disconnect();
  }, [containerRef, fromRef, toRef, curvature]);

  const coords = reverse
    ? { x1: ['90%', '-10%'], x2: ['100%', '0%'] }
    : { x1: ['10%', '110%'], x2: ['0%', '100%'] };

  return (
    <svg
      fill='none'
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className={cx('pointer-events-none absolute left-0 top-0', className)}
      aria-hidden
    >
      <path d={d} stroke={pathColor} strokeWidth={pathWidth} strokeOpacity={pathOpacity} strokeLinecap='round' />
      {!reduce && (
        <>
          <path d={d} stroke={`url(#beam-${id})`} strokeWidth={pathWidth} strokeLinecap='round' />
          <defs>
            <motion.linearGradient
              id={`beam-${id}`}
              gradientUnits='userSpaceOnUse'
              initial={{ x1: '0%', x2: '0%', y1: '0%', y2: '0%' }}
              animate={{ ...coords, y1: ['0%', '0%'], y2: ['0%', '0%'] }}
              transition={{ delay, duration, ease: [0.16, 1, 0.3, 1], repeat: once ? 0 : Infinity, repeatDelay: 0.4 }}
            >
              <stop stopColor={gradientStartColor} stopOpacity='0' />
              <stop stopColor={gradientStartColor} />
              <stop offset='32.5%' stopColor={gradientStopColor} />
              <stop offset='100%' stopColor={gradientStopColor} stopOpacity='0' />
            </motion.linearGradient>
          </defs>
        </>
      )}
    </svg>
  );
}
