import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, Gift, Heart, Sparkles } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { WordMosaic } from '../components/WordMosaic';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useMosaicModel } from '../hooks/useMosaic';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { asset } from '../utils/assets';

type Substep = 'portrait' | 'sketch';
const text = story.portrait;

export function PortraitScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const mosaic = useMosaicModel();
  const [revealed, setRevealed] = useState(false);
  const [substep, setSubstep] = useState<Substep>('portrait');

  const handleRevealed = useCallback((value: boolean) => {
    setRevealed(value);
  }, []);

  const goToSketch = () => {
    playSfx('sparkle');
    setSubstep('sketch');
  };

  const goBack = () => {
    playSfx('pop');
    setSubstep('portrait');
  };

  const finish = () => {
    playSfx('pop');
    onNext();
  };

  return (
    <section className="scene scene-portrait">
      <BackgroundMagic variant="portrait" />

      {/* The portrait stays mounted while the sketch is visible, so returning
          to it does not replay the assembly animation. */}
      <div className="portrait-layout" hidden={substep !== 'portrait'}>
        <header className="portrait-heading">
          <p className="portrait-eyebrow">{text.eyebrow}</p>
          <h2 className="portrait-title">
            <span>{text.intro[0]}</span>
            <strong>{text.intro[1]}</strong>
          </h2>
        </header>

        <div className="portrait-stage">
          {mosaic.status === 'loading' && (
            <div className="mosaic-loading" role="status" aria-live="polite">
              <span className="mosaic-loading-heart" aria-hidden="true">
                <Heart size={28} fill="#ff78b7" strokeWidth={1.5} />
              </span>
              <p>{text.loading}</p>
            </div>
          )}

          {mosaic.status === 'error' && (
            <div className="mosaic-loading mosaic-error" role="alert">
              <p>Could not arrange the portrait in this browser.</p>
              <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {mosaic.status === 'ready' && (
            <WordMosaic model={mosaic.model} reduced={reduced} onRevealedChange={handleRevealed} />
          )}
        </div>

        <div className="portrait-hints">
          <p className="portrait-zoom-hint">
            <Sparkles size={14} aria-hidden="true" />
            {text.zoomHint}
          </p>
          <p className="portrait-gesture-hint">{text.gestureHint}</p>
        </div>

        <div className="portrait-footer">
          <AnimatePresence mode="wait">
            {revealed && mosaic.status === 'ready' ? (
              <motion.button
                key="next"
                type="button"
                className="btn-primary"
                onClick={goToSketch}
                initial={reduced ? false : { opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 240, damping: 18 }}
              >
                {text.next}
              </motion.button>
            ) : (
              <motion.p
                key="waiting"
                className="portrait-waiting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduced ? 0.12 : 0.3 }}
                exit={reduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0 }}
              >
                The little words are almost ready...
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <p className="sr-only">
          This portrait is built from {mosaic.status === 'ready' ? mosaic.model.wordCount : 'many'} words. Two larger
          notes inside it read: “When you held my hand, I forgot all my stress for a moment.” and “I know that day I
          wore saree, and you was looking at me. I still remember that.”
        </p>
      </div>

      {substep === 'sketch' && (
        <div className="sketch-layout scene-scroll">
          <div className="sketch-content">
            <motion.p
              className="sketch-title"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <Eye size={18} aria-hidden="true" /> {text.sketch.title}
            </motion.p>

            <div className="sketch-frame">
              <span className="washi washi-sketch" aria-hidden="true" />
              <div className="sketch-photo">
                <motion.img
                  src={asset('assets/images/eye-sketch.webp')}
                  alt="A black and white pencil sketch of Shanika's eyes."
                  className="sketch-image"
                  draggable={false}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0.75, clipPath: 'inset(0 100% 0 0)', filter: 'grayscale(1) contrast(1.12) brightness(1.04)' }
                  }
                  animate={
                    reduced
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          clipPath: 'inset(0 0% 0 0)',
                          filter: 'grayscale(1) contrast(1.06) brightness(1)',
                        }
                  }
                  transition={{ duration: reduced ? 0.2 : 2.35, ease: [0.3, 0.05, 0.25, 1] }}
                />
                {!reduced && (
                  <>
                    <motion.span
                      className="sketch-sheen"
                      aria-hidden="true"
                      initial={{ x: '-130%', opacity: 0 }}
                      animate={{ x: ['-130%', '140%'], opacity: [0, 0.65, 0] }}
                      transition={{ duration: 2.35, ease: [0.3, 0.05, 0.25, 1] }}
                    />
                    <motion.span
                      className="sketch-pencil"
                      aria-hidden="true"
                      initial={{ left: '0%', opacity: 0, rotate: -18 }}
                      animate={{ left: ['0%', '92%'], opacity: [0, 1, 1, 0], rotate: -18 }}
                      transition={{ duration: 2.35, ease: [0.3, 0.05, 0.25, 1] }}
                    >
                      ✏️
                    </motion.span>
                  </>
                )}
              </div>
              <span className="sketch-doodle sketch-doodle-one" aria-hidden="true">♡</span>
              <span className="sketch-doodle sketch-doodle-two" aria-hidden="true">✦</span>
            </div>

            <motion.div
              className="sketch-lines"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.6 }}
            >
              <p>{text.sketch.lines[0]}</p>
              <p className="sketch-lines-strong">{text.sketch.lines[1]}</p>
            </motion.div>

            <motion.div
              className="sketch-actions"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.5 }}
            >
              <button type="button" className="btn-primary" onClick={finish}>
                <Gift size={17} aria-hidden="true" /> {text.sketch.cta}
              </button>
              <button type="button" className="btn-ghost" onClick={goBack}>
                <ArrowLeft size={15} aria-hidden="true" /> {text.sketch.back}
              </button>
            </motion.div>
          </div>
        </div>
      )}
    </section>
  );
}
