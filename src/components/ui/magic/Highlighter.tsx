'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

/**
 * Adapted from Magic UI "Highlighter" (magicui.design/r/highlighter): a
 * marker stroke drawn behind (or under) words as they scroll into view.
 * Drawn with an SVG path instead of rough-notation, so it adds no dependency.
 */
interface HighlighterProps {
  children: ReactNode;
  action?: 'highlight' | 'underline';
  color?: string;
  delay?: number;
}

export function Highlighter({ children, action = 'highlight', color = '#99f6e4', delay = 0 }: HighlighterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10%' });
  const reduce = useReducedMotion();
  const shown = inView || reduce;
  const underline = action === 'underline';

  return (
    <span ref={ref} className='relative inline-block whitespace-nowrap'>
      <svg
        aria-hidden
        viewBox='0 0 100 20'
        preserveAspectRatio='none'
        className={underline ? 'pointer-events-none absolute -bottom-1 left-0 h-2 w-full' : 'pointer-events-none absolute inset-x-[-4px] inset-y-[8%] -z-0 h-[84%] w-[calc(100%+8px)]'}
      >
        <motion.path
          d={underline ? 'M2,12 C25,6 55,16 98,8' : 'M1,11 C20,7 45,13 70,9 S95,10 99,11'}
          fill='none'
          stroke={color}
          strokeWidth={underline ? 4 : 18}
          strokeLinecap='round'
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: shown ? 1 : 0 }}
          transition={{ duration: 0.7, delay, ease: 'easeInOut' }}
        />
      </svg>
      <span className='relative'>{children}</span>
    </span>
  );
}
