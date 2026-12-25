import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Soft blur-and-rise transition between chapters. */
export function SceneTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={`scene-transition ${className}`}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.012, filter: 'blur(7px)' }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.988, filter: 'blur(7px)' }}
      transition={{ duration: reduced ? 0.15 : 0.42, ease: [0.22, 0.61, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
