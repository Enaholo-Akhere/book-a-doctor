'use client';

import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Adapted from Magic UI "Border Beam" (magicui.design/r/border-beam): a beam
 * of light travels around the border of its (relatively positioned,
 * rounded) parent. Used to mark the chosen slot and the next appointment.
 * Respects "reduce motion".
 */
interface BorderBeamProps {
  size?: number;
  duration?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
  borderWidth?: number;
  reverse?: boolean;
}

export function BorderBeam({
  size = 60,
  duration = 6,
  delay = 0,
  colorFrom = '#47b4aa',
  colorTo = '#0c8075',
  borderWidth = 1.5,
  reverse = false,
}: BorderBeamProps) {
  const reduce = useReducedMotion();
  if (reduce) return null;

  const mask: CSSProperties = {
    borderWidth,
    borderStyle: 'solid',
    borderColor: 'transparent',
    // Only the border ring shows: the inner (padding-box) layer is cut out of the full layer.
    WebkitMask: 'linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0) border-box',
    mask: 'linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0) border-box',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
  };

  return (
    <div aria-hidden className='pointer-events-none absolute inset-0 rounded-[inherit]' style={mask}>
      <motion.div
        className='absolute aspect-square'
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
          background: `linear-gradient(to left, ${colorFrom}, ${colorTo}, transparent)`,
        }}
        initial={{ offsetDistance: '0%' }}
        animate={{ offsetDistance: reverse ? ['100%', '0%'] : ['0%', '100%'] }}
        transition={{ repeat: Infinity, ease: 'linear', duration, delay: -delay }}
      />
    </div>
  );
}
