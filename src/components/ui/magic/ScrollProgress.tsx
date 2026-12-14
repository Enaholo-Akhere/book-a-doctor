'use client';

import { motion, useScroll } from 'framer-motion';

/** Adapted from Magic UI "Scroll Progress" (magicui.design/r/scroll-progress): a thin bar showing how far down the page you are. */
export function ScrollProgress({ className = '' }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      aria-hidden
      className={`fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-teal-400 via-primaryColor to-sky-400 ${className}`}
      style={{ scaleX: scrollYProgress }}
    />
  );
}
