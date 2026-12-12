'use client';

import { useCallback, useEffect, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';

/**
 * Adapted from Magic UI "Magic Card" (magicui.design/r/magic-card): a soft
 * spotlight follows the pointer and lights up the card's border. Recoloured
 * to the CareConnect teal and kept subtle for a clinical product. Pointer-only:
 * on touch screens it is just a clean card.
 */
interface MagicCardProps {
  children?: ReactNode;
  className?: string;
  gradientSize?: number;
  gradientColor?: string;
  gradientOpacity?: number;
  gradientFrom?: string;
  gradientTo?: string;
  /** Card fill behind the content. */
  background?: string;
  borderColor?: string;
}

export function MagicCard({
  children,
  className = '',
  gradientSize = 180,
  gradientColor = 'rgba(12,128,117,0.10)',
  gradientOpacity = 1,
  gradientFrom = '#0c8075',
  gradientTo = '#47b4aa',
  background = '#ffffff',
  borderColor = '#e2e8f0',
}: MagicCardProps) {
  const mouseX = useMotionValue(-gradientSize);
  const mouseY = useMotionValue(-gradientSize);

  const reset = useCallback(() => {
    mouseX.set(-gradientSize);
    mouseY.set(-gradientSize);
  }, [gradientSize, mouseX, mouseY]);

  useEffect(() => {
    reset();
  }, [reset]);

  const border = useMotionTemplate`
    linear-gradient(${background} 0 0) padding-box,
    radial-gradient(${gradientSize}px circle at ${mouseX}px ${mouseY}px, ${gradientFrom}, ${gradientTo}, ${borderColor} 100%) border-box`;
  const glow = useMotionTemplate`radial-gradient(${gradientSize}px circle at ${mouseX}px ${mouseY}px, ${gradientColor}, transparent 100%)`;

  return (
    <motion.div
      className={`group relative isolate overflow-hidden border border-transparent ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }}
      onPointerLeave={reset}
      style={{ background: border }}
    >
      <motion.div
        aria-hidden
        className='pointer-events-none absolute inset-px z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100'
        style={{ background: glow, opacity: gradientOpacity }}
      />
      <div className='relative z-20'>{children}</div>
    </motion.div>
  );
}
