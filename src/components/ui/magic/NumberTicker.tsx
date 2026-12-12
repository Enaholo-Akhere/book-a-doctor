'use client';

import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

/**
 * Adapted from Magic UI "Number Ticker" (magicui.design/r/number-ticker):
 * the number springs up to its value when it scrolls into view, and springs
 * to any new value after that.
 *
 * Changes: uses framer-motion (the same API as motion/react), formats with a
 * prefix and fixed decimals for money, jumps straight to the value when the
 * user prefers reduced motion, and exposes the final value to screen readers
 * so they don't hear the intermediate numbers.
 */
export function NumberTicker({
  value,
  decimalPlaces = 0,
  prefix = '',
  delay = 0,
  className = '',
}: {
  value: number;
  decimalPlaces?: number;
  prefix?: string;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { damping: 60, stiffness: 100 });
  const inView = useInView(ref, { once: true });

  const format = (n: number) =>
    `${n < 0 ? '−' : ''}${prefix}${Intl.NumberFormat('en-US', { minimumFractionDigits: decimalPlaces, maximumFractionDigits: decimalPlaces }).format(
      Math.abs(Number(n.toFixed(decimalPlaces)))
    )}`;

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      motionValue.jump(value);
      spring.jump(value);
      if (ref.current) ref.current.textContent = format(value);
      return;
    }
    const t = setTimeout(() => motionValue.set(value), delay * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value, reduce, delay]);

  useEffect(
    () =>
      spring.on('change', (latest) => {
        if (ref.current) ref.current.textContent = format(latest);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spring, decimalPlaces, prefix]
  );

  return (
    <span className={`inline-block tabular-nums ${className}`} aria-label={format(value)}>
      <span ref={ref} aria-hidden='true'>
        {format(reduce ? value : 0)}
      </span>
    </span>
  );
}
