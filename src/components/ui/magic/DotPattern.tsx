import { useId } from 'react';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Dot Pattern": an even field of dots behind content.
 * Drawn as one SVG <pattern> (not one element per dot) so it costs nothing
 * however large the section is. Colour comes from the text colour.
 */
export function DotPattern({
  width = 18,
  height = 18,
  cx: dotX = 1,
  cy: dotY = 1,
  cr = 1,
  className,
}: {
  width?: number;
  height?: number;
  cx?: number;
  cy?: number;
  cr?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg aria-hidden='true' className={cx('pointer-events-none absolute inset-0 h-full w-full text-slate-300', className)}>
      <defs>
        <pattern id={id} width={width} height={height} patternUnits='userSpaceOnUse'>
          <circle cx={dotX} cy={dotY} r={cr} fill='currentColor' />
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill={`url(#${id})`} />
    </svg>
  );
}
