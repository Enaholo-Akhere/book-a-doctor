import { memo, type CSSProperties } from 'react';

/**
 * Adapted from Magic UI "Ripple" (magicui.design/r/ripple): soft rings that
 * breathe behind an element. Used behind refund status icons.
 */
export const Ripple = memo(function Ripple({
  size = 56,
  rings = 3,
  color = 'rgb(20 184 166)',
  className = '',
}: {
  size?: number;
  rings?: number;
  color?: string;
  className?: string;
}) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 select-none ${className}`}>
      {Array.from({ length: rings }, (_, i) => (
        <div
          key={i}
          className='absolute left-1/2 top-1/2 animate-ripple rounded-full border motion-reduce:animate-none'
          style={
            {
              '--i': i,
              width: size + i * 22,
              height: size + i * 22,
              opacity: 0.35 - i * 0.09,
              borderColor: color,
              background: `color-mix(in srgb, ${color} 12%, transparent)`,
              transform: 'translate(-50%, -50%)',
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
});
