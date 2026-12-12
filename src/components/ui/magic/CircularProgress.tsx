'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Animated Circular Progress Bar"
 * (magicui.design/r/animated-circular-progress-bar): a gauge whose filled arc
 * and remaining arc ease to the value, with a small gap between them.
 *
 * Changes: it starts at 0 and animates to the value after mounting (the
 * original only animates on later changes), the centre takes any content
 * instead of the bare percentage, it has a label for screen readers, and
 * "reduce motion" skips the transition.
 */
export function CircularProgress({
  value,
  max = 100,
  primary,
  secondary,
  strokeWidth = 10,
  className,
  label,
  children,
}: {
  value: number;
  max?: number;
  primary: string;
  secondary: string;
  strokeWidth?: number;
  className?: string;
  label: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const target = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  const [pct, setPct] = useState(reduce ? target : 0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setPct(target));
    return () => cancelAnimationFrame(t);
  }, [target]);

  const circumference = 2 * Math.PI * 45;
  const px = circumference / 100;
  const gap = pct > 0 && pct < 100 ? 5 : 0;
  const transition = reduce ? 'none' : 'stroke-dasharray 1.1s cubic-bezier(.16,1,.3,1), transform 1.1s cubic-bezier(.16,1,.3,1)';

  return (
    <div className={cx('relative', className)} role='img' aria-label={label}>
      <svg fill='none' className='size-full' viewBox='0 0 100 100' aria-hidden='true'>
        {pct < 100 && (
          <circle
            cx='50'
            cy='50'
            r='45'
            strokeWidth={strokeWidth}
            strokeLinecap='round'
            style={{
              stroke: secondary,
              strokeDasharray: `${Math.max(0, 100 - pct - gap * 2) * px} ${circumference}`,
              transform: `rotate(${-90 + (pct + gap) * 3.6}deg)`,
              transformOrigin: '50px 50px',
              transition,
            }}
          />
        )}
        {pct > 0 && (
          <circle
            cx='50'
            cy='50'
            r='45'
            strokeWidth={strokeWidth}
            strokeLinecap='round'
            style={{
              stroke: primary,
              strokeDasharray: `${pct * px} ${circumference}`,
              transform: 'rotate(-90deg)',
              transformOrigin: '50px 50px',
              transition,
            }}
          />
        )}
      </svg>
      <div className='absolute inset-0 flex flex-col items-center justify-center text-center'>{children}</div>
    </div>
  );
}
