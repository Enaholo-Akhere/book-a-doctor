'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cx } from './cx';

/**
 * Adapted from Magic UI "Word Rotate": words take turns sliding in. Screen
 * readers get the full list once instead of a changing word; with reduced
 * motion the first word just stays.
 */
export function WordRotate({ words, duration = 2600, className }: { words: string[]; duration?: number; className?: string }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || words.length < 2) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % words.length), duration);
    return () => window.clearInterval(t);
  }, [words, duration, reduce]);

  return (
    <span className='relative inline-grid overflow-hidden align-bottom'>
      <span className='sr-only'>{words.join(', ')}</span>
      {/* Reserve the width of the longest word so the line doesn't jump. */}
      <span aria-hidden className='invisible col-start-1 row-start-1 whitespace-nowrap'>
        {words.reduce((a, b) => (b.length > a.length ? b : a), '')}
      </span>
      <AnimatePresence mode='wait' initial={false}>
        <motion.span
          key={words[index]}
          aria-hidden
          initial={{ opacity: 0, y: '60%' }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: '-60%' }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={cx('col-start-1 row-start-1 whitespace-nowrap', className)}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
