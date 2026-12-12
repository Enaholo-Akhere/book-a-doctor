import type { CSSProperties, ReactNode } from 'react';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Animated Shiny Text"
 * (magicui.design/r/animated-shiny-text): a soft glare pans across the text
 * every few seconds. `tone="light"` is for dark backgrounds. The shine runs
 * only when the user allows motion.
 */
export function AnimatedShinyText({
  children,
  className,
  tone = 'dark',
  shimmerWidth = 90,
}: {
  children: ReactNode;
  className?: string;
  tone?: 'dark' | 'light';
  shimmerWidth?: number;
}) {
  return (
    <span
      style={{ '--shiny-width': `${shimmerWidth}px` } as CSSProperties}
      className={cx(
        'bg-clip-text bg-no-repeat bg-position-[0_0] bg-size-[var(--shiny-width)_100%] motion-safe:animate-shiny-text [transition:background-position_1s_cubic-bezier(.6,.6,0,1)_infinite]',
        'bg-linear-to-r from-transparent via-50% to-transparent',
        tone === 'light' ? 'text-white/75 via-white' : 'text-slate-500 via-headingColor',
        className
      )}
    >
      {children}
    </span>
  );
}
