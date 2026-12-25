import { useCallback, useEffect, useRef, useState } from 'react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { Letter } from '../components/Letter';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { SfxName } from '../config/music';

const dissolveBits = ['💗', '✨', '💌', '⭐', '🦋', '🌸', '💕', '✨', '💖', '⭐', '🩷', '🌷', '✨', '💗'];

export function LetterScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleNext = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    playSfx('sparkle');
    timerRef.current = window.setTimeout(onNext, reduced ? 180 : 640);
  }, [leaving, onNext, playSfx, reduced]);

  return (
    <section className={`scene scene-letter ${leaving ? 'is-leaving' : ''}`}>
      <BackgroundMagic variant="letter" />
      <div className="letter-stage">
        <div className="letter-paper-wrap">
          <Letter onNext={handleNext} busy={leaving} />
        </div>
      </div>

      {leaving && (
        <div className="letter-dissolve" aria-hidden="true">
          {dissolveBits.map((bit, index) => (
            <span key={index} style={{ ['--i' as string]: index }}>
              {bit}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
