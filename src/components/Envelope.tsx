import { useEffect, useState, type KeyboardEvent } from 'react';
import { story } from '../config/story';
import { TeddyBear } from './TeddyBear';

type Phase = 'closed' | 'flap' | 'out' | 'expand';
const phaseOrder: Record<Phase, number> = { closed: 0, flap: 1, out: 2, expand: 3 };

/**
 * The opening envelope. The animation runs in phases:
 * shake -> seal opens -> flap lifts -> letter slides out -> letter unfolds.
 */
export function Envelope({
  opening,
  reduced,
  onOpen,
  onOpened,
}: {
  opening: boolean;
  reduced: boolean;
  onOpen: () => void;
  onOpened: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('closed');
  const text = story.envelope;

  useEffect(() => {
    if (!opening) return;
    if (reduced) {
      setPhase('expand');
      const quick = window.setTimeout(onOpened, 220);
      return () => window.clearTimeout(quick);
    }

    const timers: number[] = [];
    timers.push(window.setTimeout(() => setPhase('flap'), 330));
    timers.push(window.setTimeout(() => setPhase('out'), 780));
    timers.push(window.setTimeout(() => setPhase('expand'), 1340));
    timers.push(window.setTimeout(onOpened, 2440));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [opening, reduced, onOpened]);

  const stage = phaseOrder[phase];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (opening) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };

  return (
    <div
      className={`envelope-scene ${opening ? 'is-opening' : ''} ${phase !== 'closed' ? 'is-flap' : ''} ${
        stage >= 2 ? 'is-out' : ''
      } ${stage >= 3 ? 'is-expand' : ''} ${reduced ? 'is-reduced' : ''}`}
    >
      <span className="envelope-aura" aria-hidden="true" />
      <span className="envelope-orbit orbit-one" aria-hidden="true">💗</span>
      <span className="envelope-orbit orbit-two" aria-hidden="true">✨</span>
      <span className="envelope-orbit orbit-three" aria-hidden="true">🌸</span>
      <span className="envelope-orbit orbit-four" aria-hidden="true">💌</span>

      <div
        className="env-float"
        role="button"
        tabIndex={opening ? -1 : 0}
        aria-label="Open your surprise envelope"
        aria-disabled={opening}
        onClick={opening ? undefined : onOpen}
        onKeyDown={handleKeyDown}
      >
        <span className="env-ground-shadow" aria-hidden="true" />

        {/* Peeking bears sit behind the envelope until it opens. */}
        <span className="env-bear env-bear-left" aria-hidden="true">
          <TeddyBear variant="cream" pose={opening ? 'celebrate' : 'peek'} expression={opening ? 'joy' : 'happy'} />
        </span>
        <span className="env-bear env-bear-right" aria-hidden="true">
          <TeddyBear variant="pink" pose={opening ? 'celebrate' : 'wave'} expression="happy" flip />
        </span>

        {/* Envelope back + letter */}
        <div className="env-body" aria-hidden="true">
          <span className="env-body-back" />
          <span className="env-fold-left" />
          <span className="env-fold-right" />

          <div className="env-letter">
            <div className="env-letter-paper">
              <span className="env-letter-top">
                <span className="env-letter-to">for Shanika</span>
                <span className="env-letter-heart">💗</span>
              </span>
              <span className="env-letter-lines">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="env-letter-sign">— Krishna</span>
            </div>
          </div>

          <span className="env-front-fold" />
          <span className="env-front-shine" />
          <span className="env-front-name">{text.name.replace(' 💗', '')}</span>
          <span className="env-front-sub">a little surprise</span>
          <span className="env-stamp">
            <span>{text.stampTop}</span>
            <i>♥</i>
            <span>{text.stampBottom}</span>
          </span>
        </div>

        {/* Top flap with a real hinge at the fold */}
        <span className="env-flap" aria-hidden="true">
          <span className="env-flap-front" />
          <span className="env-flap-back" />
        </span>

        {/* Heart-shaped wax seal */}
        <span className="env-seal" aria-hidden="true">
          <svg viewBox="-22 -22 44 44">
            <defs>
              <radialGradient id="seal-wax" cx="35%" cy="28%" r="80%">
                <stop offset="0%" stopColor="#ff95c5" />
                <stop offset="65%" stopColor="#f25d9f" />
                <stop offset="100%" stopColor="#cc3b7e" />
              </radialGradient>
            </defs>
            <path
              d="M0 16 C-20 3 -20 -12 -8.8 -16 C-3.4 -17.5 0 -13.8 0 -10 C0 -13.8 3.4 -17.5 8.8 -16 C20 -12 20 3 0 16 Z"
              fill="url(#seal-wax)"
              stroke="#ffd4e6"
              strokeWidth="1.2"
            />
            <path d="M-10 -10 C-11.6 -7 -10.8 -4 -9 -2.2" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <b>{text.sealLetter}</b>
        </span>

        {/* Little sparkles escaping when the letter unfolds */}
        <span className="env-poppers" aria-hidden="true">
          {['💗', '✨', '💕', '⭐', '🩷', '🌸', '✨', '💖'].map((char, index) => (
            <i key={index} style={{ ['--i' as string]: index }}>
              {char}
            </i>
          ))}
        </span>
      </div>
    </div>
  );
}
