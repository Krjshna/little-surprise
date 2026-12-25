import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Gift, Heart } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { Confetti } from '../components/Confetti';
import { GiftBox } from '../components/GiftBox';
import { TeddyBear } from '../components/TeddyBear';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useReducedMotion } from '../hooks/useReducedMotion';

const text = story.gift;

export function GiftScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const [opened, setOpened] = useState(false);
  const [burst, setBurst] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
    },
    [],
  );

  const openGift = useCallback(() => {
    if (opened) return;
    setOpened(true);
    setBurst((value) => value + 1);
    playSfx('gift');
    scrollTimerRef.current = window.setTimeout(() => {
      ctaRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }, 700);
  }, [opened, playSfx, reduced]);

  const handleNext = () => {
    playSfx('sparkle');
    onNext();
  };

  return (
    <section className={`scene scene-gift ${opened ? 'is-opened' : ''}`}>
      <BackgroundMagic variant="gift" />

      <div className="confetti-layer" aria-hidden="true">
        {!reduced && opened && (
          <>
            <Confetti active mode="burst" count={108} originX={0.5} originY={0.48} durationMs={3100} trigger={burst} />
            <Confetti active mode="rain" count={84} durationMs={4200} trigger={burst} />
          </>
        )}
      </div>

      <div className="scene-scroll gift-scroll" ref={scrollRef}>
        <motion.header
          className="gift-heading"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="gift-eyebrow">{text.eyebrow}</p>
          <h2 className="gift-title">{text.title}</h2>
          <p className="gift-line">{text.line}</p>
        </motion.header>

        <motion.div
          className={`gift-bears ${opened ? 'is-open' : ''}`}
          initial={reduced ? false : { opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.12 }}
        >
          <span className="gift-bear gift-bear-left" aria-hidden="true">
            <TeddyBear
              variant="cream"
              pose={opened ? 'hug' : 'carry'}
              expression={opened ? 'joy' : 'happy'}
            />
          </span>
          <span className="gift-bear gift-bear-right" aria-hidden="true">
            <TeddyBear
              variant="pink"
              pose={opened ? 'hug' : 'carry'}
              expression={opened ? 'joy' : 'happy'}
              flip
            />
          </span>

          <span className="gift-hug-hearts" aria-hidden="true">
            <i>💗</i>
            <i>💕</i>
            <i>✨</i>
          </span>

          <span className="gift-box-wrap">
            <GiftBox open={opened} onOpen={openGift} reduced={reduced} />
          </span>
        </motion.div>

        {!opened ? (
          <motion.div
            className="gift-footer"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26, duration: 0.4 }}
          >
            <button type="button" className="btn-primary gift-open-btn" onClick={openGift}>
              <Gift size={18} aria-hidden="true" /> {text.cta}
            </button>
          </motion.div>
        ) : (
          <motion.div
            className="gift-after"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42, duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <div className="gift-message-card">
              <Heart size={18} fill="#ff78b7" aria-hidden="true" />
              <p>{text.hugLine}</p>
            </div>
            <p className="gift-care-line">{text.careLine}</p>

            <div className="gift-flower-bear">
              <span className="gift-flower-bear-art" aria-hidden="true">
                <TeddyBear variant="cream" pose="flowers" expression="happy" />
              </span>
              <p>{text.flowerCaption}</p>
            </div>

            <div className="gift-footer" ref={ctaRef}>
              <button type="button" className="btn-primary" onClick={handleNext}>
                {text.next}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
