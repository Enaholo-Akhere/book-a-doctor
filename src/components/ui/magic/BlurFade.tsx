'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion, type Variants } from 'framer-motion';

/**
 * Adapted from Magic UI "Blur Fade" (magicui.design/r/blur-fade): content
 * slides a few pixels and sharpens from a blur as it appears.
 *
 * Changes: framer-motion instead of motion/react, an `as` prop for table
 * rows and list items, and with "reduce motion" it renders without any
 * movement or blur.
 */
export function BlurFade({
  children,
  className,
  delay = 0,
  duration = 0.4,
  offset = 8,
  direction = 'up',
  inView = false,
  blur = '6px',
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  offset?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  inView?: boolean;
  blur?: string;
  as?: 'div' | 'li' | 'tr' | 'section';
}) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const axis = direction === 'left' || direction === 'right' ? 'x' : 'y';
  const sign = direction === 'down' || direction === 'right' ? -1 : 1;
  const variants: Variants = reduce
    ? { hidden: { opacity: 1 }, visible: { opacity: 1 } }
    : {
        hidden: { [axis]: sign * offset, opacity: 0, filter: `blur(${blur})` },
        visible: { [axis]: 0, opacity: 1, filter: 'blur(0px)' },
      };
  const Tag = motion[as];

  return (
    <Tag
      ref={ref}
      className={className}
      initial='hidden'
      animate={!inView || seen ? 'visible' : 'hidden'}
      variants={variants}
      transition={{ delay: 0.04 + delay, duration, ease: 'easeOut' }}
    >
      {children}
    </Tag>
  );
}
