import type { CSSProperties } from 'react';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Shine Border" (magicui.design/r/shine-border): a
 * soft light runs around the border of its relatively positioned, rounded
 * parent. The animation only runs when the user allows motion
 * (`motion-safe:`); otherwise the border stays still.
 */
export function ShineBorder({
  borderWidth = 1,
  duration = 14,
  shineColor = '#000000',
  className,
}: {
  borderWidth?: number;
  duration?: number;
  shineColor?: string | string[];
  className?: string;
}) {
  return (
    <div
      aria-hidden='true'
      style={
        {
          '--border-width': `${borderWidth}px`,
          '--duration': `${duration}s`,
          backgroundImage: `radial-gradient(transparent,transparent, ${Array.isArray(shineColor) ? shineColor.join(',') : shineColor},transparent,transparent)`,
          backgroundSize: '300% 300%',
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          padding: 'var(--border-width)',
        } as CSSProperties
      }
      className={cx(
        'pointer-events-none absolute inset-0 size-full rounded-[inherit] will-change-[background-position] motion-safe:animate-shine',
        className
      )}
    />
  );
}
