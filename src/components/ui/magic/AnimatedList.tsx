'use client';

import { Children, isValidElement, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * Adapted from Magic UI "Animated List" (magicui.design/r/animated-list):
 * items spring in one after another. Unlike the original (which prepends,
 * like a notification feed) this keeps the given order, so it reads as a
 * timeline, and it plays once rather than looping.
 */
export function AnimatedList({ children, delay = 180, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const items = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? items.length : 0);

  useEffect(() => {
    if (reduce) {
      setShown(items.length);
      return;
    }
    if (shown >= items.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 60 : delay);
    return () => clearTimeout(t);
  }, [shown, items.length, delay, reduce]);

  return (
    <div className={className}>
      <AnimatePresence initial={false}>
        {items.slice(0, shown).map((item) => (
          <motion.div
            key={item.key}
            layout
            initial={{ scale: 0.92, opacity: 0, y: -6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 32 }}
          >
            {item}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
