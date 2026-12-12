'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Animated Grid Pattern"
 * (magicui.design/r/animated-grid-pattern): a fine SVG grid where a few
 * squares fade in and out at random positions.
 *
 * Changes: framer-motion, fewer squares by default (it sits behind
 * figures, so it must stay quiet), and with "reduce motion" only the
 * static grid is drawn.
 */
export function AnimatedGridPattern({
  width = 36,
  height = 36,
  numSquares = 18,
  maxOpacity = 0.25,
  duration = 4,
  repeatDelay = 0.6,
  className,
}: {
  width?: number;
  height?: number;
  numSquares?: number;
  maxOpacity?: number;
  duration?: number;
  repeatDelay?: number;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<SVGSVGElement | null>(null);
  const reduce = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [squares, setSquares] = useState<Array<{ id: number; pos: [number, number]; n: number }>>([]);

  const randomPos = useCallback(
    (): [number, number] => [Math.floor((Math.random() * size.w) / width), Math.floor((Math.random() * size.h) / height)],
    [size.w, size.h, width, height]
  );

  useEffect(() => {
    if (!size.w || !size.h || reduce) return;
    setSquares(Array.from({ length: numSquares }, (_, i) => ({ id: i, pos: randomPos(), n: 0 })));
  }, [size.w, size.h, numSquares, randomPos, reduce]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const move = (sid: number) =>
    setSquares((list) => {
      const cur = list[sid];
      if (!cur) return list;
      const next = list.slice();
      next[sid] = { ...cur, pos: randomPos(), n: cur.n + 1 };
      return next;
    });

  return (
    <svg ref={ref} aria-hidden='true' className={cx('pointer-events-none absolute inset-0 h-full w-full', className)}>
      <defs>
        <pattern id={id} width={width} height={height} patternUnits='userSpaceOnUse' x={-1} y={-1}>
          <path d={`M.5 ${height}V.5H${width}`} fill='none' />
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill={`url(#${id})`} strokeWidth={0} />
      <svg x={-1} y={-1} className='overflow-visible'>
        {squares.map(({ pos: [x, y], id: sid, n }, i) => (
          <motion.rect
            key={`${sid}-${n}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: maxOpacity }}
            transition={{ duration, repeat: 1, delay: i * 0.12, repeatType: 'reverse', repeatDelay }}
            onAnimationComplete={() => move(sid)}
            width={width - 1}
            height={height - 1}
            x={x * width + 1}
            y={y * height + 1}
            fill='currentColor'
            strokeWidth='0'
          />
        ))}
      </svg>
    </svg>
  );
}
