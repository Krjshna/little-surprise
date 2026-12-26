import { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { Music2 } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { Confetti } from '../components/Confetti';
import { Envelope } from '../components/Envelope';
import { story } from '../config/story';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { SfxName } from '../config/music';

export function WelcomeScene({
  onNext,
  onOpen,
  playSfx,
}: {
  onOpen: () => void;
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const text = story.envelope;

  const handleOpen = useCallback(() => {
    if (opening) return;
    onOpen();
    setOpening(true);
    playSfx('open');
  }, [opening, onOpen, playSfx]);

  return (
    <section className="scene scene-welcome">
      <BackgroundMagic variant="bright" />

      <div className="welcome-cloud welcome-cloud-left" aria-hidden="true" />
      <div className="welcome-cloud welcome-cloud-right" aria-hidden="true" />

      <div className="scene-scroll welcome-scroll">
        <header className="welcome-heading">
          <motion.p
            className="welcome-kicker"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.55, ease: 'easeOut' }}
          >
            {text.kicker}
          </motion.p>
          <motion.h1
            className="welcome-name"
            initial={reduced ? false : { opacity: 0, scale: 0.86, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 190, damping: 15, delay: 0.28 }}
          >
            <span>{text.name.replace(' 💗', '')}</span>
            <motion.span
              className="welcome-name-heart"
              animate={reduced ? undefined : { scale: [1, 1.16, 1], rotate: [0, -7, 7, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              aria-hidden="true"
            >
              💗
            </motion.span>
          </motion.h1>
        </header>

        <motion.div
          className="welcome-envelope-wrap"
          initial={reduced ? false : { opacity: 0, y: 26, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 15, delay: 0.42 }}
        >
          <Envelope opening={opening} reduced={reduced} onOpen={handleOpen} onOpened={onNext} />
        </motion.div>

        <motion.div
          className="welcome-footer"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.62, duration: 0.5, ease: 'easeOut' }}
        >
          <p className="welcome-sub">{text.sub}</p>
          <button
            type="button"
            className={`btn-primary welcome-cta ${opening ? 'is-busy' : ''}`}
            onClick={handleOpen}
            disabled={opening}
          >
            {opening ? 'Opening your surprise...' : text.cta}
          </button>
          <p className="welcome-ps">{text.ps}</p>
          <p className="welcome-music-hint">
            <Music2 size={13} strokeWidth={2.4} aria-hidden="true" />
            {text.musicHint}
          </p>
        </motion.div>
      </div>

      <Confetti
        active={opening && !reduced}
        mode="burst"
        count={74}
        originX={0.5}
        originY={0.44}
        durationMs={2500}
      />
    </section>
  );
}
