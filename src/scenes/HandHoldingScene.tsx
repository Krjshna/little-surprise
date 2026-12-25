import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { CuteHeart, TeddyBear } from '../components/TeddyBear';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useReducedMotion } from '../hooks/useReducedMotion';

const text = story.handHolding;
const HOLD_INDEX = text.lines.findIndex((line) => 'moment' in line && line.moment);

// One line at a time, with a small pause after "When you held my hand...".
const revealAt = [250, 1050, 2050, 3150, 5000, 6300, 7350, 8400, 9450, 10650];

export function HandHoldingScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(reduced ? text.lines.length : 0);
  const latestRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (reduced) {
      setVisibleCount(text.lines.length);
      return;
    }
    const timers: number[] = [];
    text.lines.forEach((_, index) => {
      timers.push(
        window.setTimeout(() => {
          setVisibleCount(index + 1);
        }, revealAt[index] ?? 250 + index * 1000),
      );
    });
    timersRef.current = timers;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reduced]);

  const holding = visibleCount > HOLD_INDEX;
  const finished = visibleCount >= text.lines.length;

  // Keep the newest line and the final button in view on shorter phones.
  useEffect(() => {
    if (visibleCount === 0) return;
    const target = finished ? ctaRef.current : latestRef.current;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      target.scrollIntoView({
        block: 'nearest',
        behavior: reduced ? 'auto' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [visibleCount, finished, reduced]);

  const showAll = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    setVisibleCount(text.lines.length);
    playSfx('pop');
  }, [playSfx]);

  const handleNext = useCallback(() => {
    playSfx('sparkle');
    onNext();
  }, [onNext, playSfx]);

  return (
    <section className={`scene scene-hand ${holding ? 'is-holding' : ''} ${finished ? 'is-finished' : ''}`}>
      <BackgroundMagic variant="soft" />
      <span className="hand-warmth" aria-hidden="true" />

      <div className="scene-scroll hand-scroll">
        <div className="hand-bears" aria-hidden="true">
          <span className="hand-halo" />
          <span className="hand-bear hand-bear-left">
            <TeddyBear variant="cream" pose="hold-right" expression="calm" />
          </span>
          <span className="hand-bear hand-bear-right">
            <TeddyBear variant="pink" pose="hold-left" expression="calm" />
          </span>

          <span className="hand-heart-glow">
            <CuteHeart size={36} color="#ff78b7" />
          </span>
          <span className="hand-floaters">
            <i>💗</i>
            <i>✨</i>
            <i>💕</i>
            <i>🩷</i>
            <i>✨</i>
          </span>
        </div>

        <div className="hand-lines" aria-live="polite">
          {text.lines.slice(0, visibleCount).map((line, index) => {
            const isMoment = 'moment' in line && line.moment;
            const isLast = index === text.lines.length - 1;
            const isOpening = index === 0;
            return (
              <motion.p
                key={line.text}
                ref={index === visibleCount - 1 ? latestRef : undefined}
                className={`hand-line ${isMoment ? 'hand-line-moment' : ''} ${isLast ? 'hand-line-last' : ''} ${
                  isOpening ? 'hand-line-opening' : ''
                }`}
                initial={reduced ? false : { opacity: 0, y: 14, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }}
              >
                {line.text}
              </motion.p>
            );
          })}
          {holding && (
            <motion.span
              className="hand-lines-heart"
              initial={reduced ? false : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 240, damping: 15 }}
              aria-hidden="true"
            >
              <CuteHeart size={20} color="#ff78b7" />
            </motion.span>
          )}
        </div>

        <div className="hand-footer" ref={ctaRef}>
          {finished ? (
            <motion.button
              type="button"
              className="btn-primary"
              onClick={handleNext}
              initial={reduced ? false : { opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            >
              {text.cta}
            </motion.button>
          ) : (
            <button type="button" className="btn-text" onClick={showAll}>
              {text.showAll} ↓
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
