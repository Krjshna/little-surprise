import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Music2, RotateCcw } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { Confetti } from '../components/Confetti';
import { CuteHeart, TeddyBear } from '../components/TeddyBear';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useReducedMotion } from '../hooks/useReducedMotion';

import { dismissFailure, requestDeletion, retry, useDelivery } from '../utils/delivery';

function DeliveryOptions() {
  const state = useDelivery();
  const [request, setRequest] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  if (state === 'failed') return (
    <div className="delivery-note">
      <p>Your smile mission is complete! 💗 But we couldn’t confirm your optional photo delivery.</p>
      <button className="btn-secondary" onClick={retry}>Try Again 💌</button>
      <button className="btn-text" onClick={dismissFailure}>Finish Anyway 😊</button>
    </div>
  );
  if (state !== 'stored') return null;
  if (request === 'sent') return <p role="status">Deletion request sent to Krishna.</p>;
  return <button className="btn-text" disabled={request === 'sending'} onClick={async () => {
    setRequest('sending');
    setRequest(await requestDeletion() ? 'sent' : 'error');
  }}>{request === 'error' ? 'Retry deletion request' : 'Ask Krishna to delete my shared photo'}</button>;
}

type FinalPhase = 'letter' | 'finale';
type ExchangeStage = 'offer' | 'accepted' | 'wave';

const text = story.final;

export function FinalScene({
  onReplay,
  onEnterFinale,
  onToggleMusic,
  playSfx,
  musicOn,
}: {
  onReplay: () => void;
  onEnterFinale: () => void;
  onToggleMusic: () => void;
  playSfx: (name: SfxName) => void;
  musicOn: boolean;
}) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<FinalPhase>('letter');
  const [exchange, setExchange] = useState<ExchangeStage>(reduced ? 'wave' : 'offer');
  const enteredFinaleRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const finaleRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // Start the heart exchange when the finale appears.
  useEffect(() => {
    if (phase !== 'finale') return;
    clearTimers();
    setExchange(reduced ? 'wave' : 'offer');
    if (reduced) return;
    timersRef.current.push(window.setTimeout(() => setExchange('accepted'), 2050));
    timersRef.current.push(window.setTimeout(() => setExchange('wave'), 3950));
    return clearTimers;
  }, [phase, reduced, clearTimers]);

  // Fade out the music once, when she reaches the finale.
  useEffect(() => {
    if (phase === 'finale' && !enteredFinaleRef.current) {
      enteredFinaleRef.current = true;
      onEnterFinale();
    }
    if (phase === 'letter') enteredFinaleRef.current = false;
  }, [phase, onEnterFinale]);

  useEffect(() => {
    if (phase === 'finale') {
      const frame = requestAnimationFrame(() => {
        finaleRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
        scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [phase]);

  const goToFinale = () => {
    playSfx('sparkle');
    setPhase('finale');
  };

  const readAgain = () => {
    playSfx('pop');
    setPhase('letter');
  };

  if (phase === 'finale') {
    return (
      <section className="scene scene-final scene-finale" ref={finaleRef}>
        <BackgroundMagic variant="final" />
        <span className="finale-aura" aria-hidden="true" />

        {!reduced && (
          <div className="confetti-layer" aria-hidden="true">
            <Confetti active mode="gentle" count={52} durationMs={5200} />
          </div>
        )}

        <div className="finale-rising-hearts" aria-hidden="true">
          {['💗', '💕', '🩷', '✨', '💖', '💗', '✨', '💕', '🌸', '💖'].map((char, index) => (
            <span key={index} style={{ ['--i' as string]: index }}>
              {char}
            </span>
          ))}
        </div>

        <div className="scene-scroll finale-scroll">
          <motion.div
            className="finale-content"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <div className={`finale-bears stage-${exchange}`} aria-hidden="true">
              <span className="finale-bear finale-bear-left">
                <TeddyBear
                  variant="cream"
                  pose={exchange === 'offer' ? 'give-heart' : exchange === 'accepted' ? 'cheer' : 'wave'}
                  expression="joy"
                />
              </span>
              <span className="finale-bear finale-bear-right">
                <TeddyBear
                  variant="pink"
                  pose={exchange === 'offer' ? 'receive' : exchange === 'accepted' ? 'heart' : 'wave'}
                  expression={exchange === 'wave' ? 'joy' : 'happy'}
                  flip
                />
              </span>

              {exchange === 'offer' && !reduced && (
                <motion.span
                  className="finale-flying-heart"
                  initial={{ left: '40%', top: '44%', scale: 0.55, opacity: 0 }}
                  animate={{
                    left: ['40%', '50%', '61%'],
                    top: ['44%', '25%', '41%'],
                    scale: [0.55, 1.2, 0.95],
                    opacity: [0, 1, 1],
                  }}
                  transition={{ delay: 0.45, duration: 1.55, ease: [0.25, 0.6, 0.35, 1] }}
                >
                  <CuteHeart size={34} color="#ff5fa3" />
                </motion.span>
              )}
              {exchange !== 'offer' && (
                <motion.span
                  className="finale-accepted-heart"
                  initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 13 }}
                >
                  <CuteHeart size={26} color="#ff5fa3" />
                </motion.span>
              )}
            </div>

            <p className="finale-eyebrow">
              <Heart size={13} fill="#ff78b7" aria-hidden="true" /> for Shanika 💗
            </p>
            <h2 className="finale-title">{text.finale.title}</h2>
            <p className="finale-line">{text.finale.line}</p>

            <DeliveryOptions />
            <div className="finale-controls">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  playSfx('pop');
                  dismissFailure();
                  onReplay();
                }}
              >
                <RotateCcw size={17} aria-hidden="true" /> {text.finale.replay}
              </button>
              <button type="button" className="btn-secondary" onClick={onToggleMusic}>
                <Music2 size={17} aria-hidden="true" /> {musicOn ? text.finale.musicOff : text.finale.musicOn}
              </button>
            </div>

            <button type="button" className="btn-text finale-read-again" onClick={readAgain}>
              {text.finale.readAgain}
            </button>

            <p className="finale-credit">Made with care, just for you. — {story.final.signature}</p>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section className={`scene scene-final scene-final-letter ${reduced ? 'is-reduced' : ''}`}>
      <BackgroundMagic variant="final" />

      <div className="scene-scroll final-letter-scroll" ref={scrollRef}>
        <div className="final-bears-wrap">
          <div className="final-bears is-holding" aria-hidden="true">
            <span className="hand-halo" />
            <span className="hand-bear hand-bear-left">
              <TeddyBear variant="cream" pose="hold-right" expression="calm" />
            </span>
            <span className="hand-bear hand-bear-right">
              <TeddyBear variant="pink" pose="hold-left" expression="calm" />
            </span>
            <span className="hand-heart-glow">
              <CuteHeart size={30} color="#ff78b7" />
            </span>
          </div>
        </div>

        <motion.article
          className="final-letter"
          initial={reduced ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1], delay: 0.08 }}
        >
          <span className="final-letter-tape" aria-hidden="true" />
          <p className="final-eyebrow">{text.eyebrow}</p>
          <h2 className="final-greeting">{text.greeting}</h2>

          <div className="final-body">
            {text.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <p className="final-closing">{text.closing}</p>

          <div className="final-signoff">
            <span>{text.signoff}</span>
            <strong>{text.signature}</strong>
          </div>

          <div className="final-letter-actions">
            <button type="button" className="btn-primary" onClick={goToFinale}>
              {text.next}
            </button>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
