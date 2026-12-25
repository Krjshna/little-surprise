import { motion } from 'motion/react';
import { Heart, Quote, Sparkles } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { TeddyBear } from '../components/TeddyBear';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useReducedMotion } from '../hooks/useReducedMotion';

const text = story.memory;

export function MemoryScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();

  const rise = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.55, ease: [0.22, 0.61, 0.36, 1] as const },
  });

  return (
    <section className="scene scene-memory">
      <BackgroundMagic variant="scrapbook" />

      <div className="scene-scroll memory-scroll">
        <div className="scrapbook-stack">
          <span className="scrapbook-sheet sheet-back" aria-hidden="true" />
          <span className="scrapbook-sheet sheet-middle" aria-hidden="true" />

          <motion.article className="scrapbook-page" {...rise(0.05)}>
            <span className="washi washi-memory-left" aria-hidden="true" />
            <span className="washi washi-memory-right" aria-hidden="true" />
            <span className="scrapbook-dots" aria-hidden="true" />

            <Sparkles className="memory-sparkle memory-sparkle-one" size={20} aria-hidden="true" />
            <Heart className="memory-sparkle memory-sparkle-two" size={17} fill="#ff78b7" aria-hidden="true" />

            <div className="memory-intro">
              {text.intro.map((line, index) => (
                <motion.p key={line} {...rise(0.2 + index * 0.18)}>
                  {line}
                </motion.p>
              ))}
            </div>

            <motion.p className="memory-lead" {...rise(0.62)}>
              {text.lead}
            </motion.p>

            <motion.div
              className="memory-bubble-wrap"
              initial={reduced ? false : { opacity: 0, scale: 0.88, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ delay: 0.82, type: 'spring', stiffness: 190, damping: 16 }}
            >
              <Quote className="memory-quote-mark" size={28} aria-hidden="true" />
              <blockquote className="memory-quote">{text.quote}</blockquote>
              <span className="memory-quote-tag">— Shanika, that day</span>
            </motion.div>

            <motion.div className="memory-reply" {...rise(1.02)}>
              <p>{text.reply[0]}</p>
              <p className="memory-reply-strong">{text.reply[1]}</p>
            </motion.div>

            <motion.div
              className="memory-bottom"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.22, duration: 0.45 }}
            >
              <p className="memory-caption">
                <Heart size={12} fill="#ff78b7" aria-hidden="true" /> {text.caption}
              </p>
              <div className="memory-bear-wrap" aria-hidden="true">
                <span className="memory-blush memory-blush-one">😊</span>
                <span className="memory-blush memory-blush-two">💕</span>
                <span className="memory-blush memory-blush-three">🌸</span>
                <TeddyBear variant="pink" pose="shy" />
              </div>
            </motion.div>
          </motion.article>
        </div>

        <motion.div
          className="memory-footer"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4, duration: 0.4 }}
        >
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              playSfx('sparkle');
              onNext();
            }}
          >
            {text.cta}
          </button>
        </motion.div>
      </div>
    </section>
  );
}
