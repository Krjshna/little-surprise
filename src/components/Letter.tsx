import { motion } from 'motion/react';
import { Heart, Sparkles } from 'lucide-react';
import { story } from '../config/story';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { TeddyBear } from './TeddyBear';

/** Handwritten letter card used in scene two. */
export function Letter({ onNext, busy }: { onNext: () => void; busy: boolean }) {
  const reduced = useReducedMotion();
  const text = story.letter;

  return (
    <article className="letter-paper">
      <span className="washi washi-letter" aria-hidden="true" />
      <span className="letter-doodle letter-doodle-heart" aria-hidden="true">
        <Heart size={22} fill="#ff78b7" strokeWidth={1.8} />
      </span>
      <span className="letter-doodle letter-doodle-sparkle" aria-hidden="true">
        <Sparkles size={22} />
      </span>
      <span className="letter-doodle letter-doodle-line" aria-hidden="true" />

      <h2 className="letter-greeting">
        {text.greeting.split(' ').map((word, index) =>
          word === '💗' ? (
            <span key={index} className="letter-greeting-heart">
              💗
            </span>
          ) : (
            <span key={index}>{word} </span>
          ),
        )}
      </h2>

      <div className="letter-body">
        {text.paragraphs.map((paragraph, index) => (
          <motion.p
            key={paragraph}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.13, duration: 0.42, ease: 'easeOut' }}
          >
            {paragraph}
          </motion.p>
        ))}
      </div>

      <p className="letter-signoff">{text.signoff}</p>

      <div className="letter-actions">
        <button type="button" className="btn-primary" onClick={onNext} disabled={busy}>
          {text.cta}
        </button>
      </div>

      <div className="letter-bear" aria-hidden="true">
        <TeddyBear variant="cream" pose="heart" />
      </div>
    </article>
  );
}
