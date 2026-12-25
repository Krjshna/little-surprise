import { useMemo, type CSSProperties } from 'react';
import { makeSeededRandom } from '../utils/mosaic';

type Variant = 'bright' | 'letter' | 'soft' | 'scrapbook' | 'portrait' | 'gift' | 'final';

type Particle = {
  kind: 'heart' | 'sparkle' | 'petal' | 'star' | 'cloud' | 'butterfly' | 'glow' | 'emoji';
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  drift: number;
  rotate: number;
  opacity: number;
  color: string;
  char?: string;
};

type Recipe = {
  seed: number;
  heart: number;
  sparkle: number;
  petal: number;
  star: number;
  cloud: number;
  butterfly: number;
  glow: number;
  emoji: number;
};

const recipes: Record<Variant, Recipe> = {
  bright: { seed: 11, heart: 6, sparkle: 7, petal: 5, star: 3, cloud: 2, butterfly: 2, glow: 0, emoji: 3 },
  letter: { seed: 23, heart: 4, sparkle: 5, petal: 3, star: 2, cloud: 1, butterfly: 1, glow: 0, emoji: 2 },
  soft: { seed: 37, heart: 5, sparkle: 3, petal: 1, star: 0, cloud: 0, butterfly: 0, glow: 6, emoji: 0 },
  scrapbook: { seed: 41, heart: 3, sparkle: 5, petal: 7, star: 5, cloud: 0, butterfly: 1, glow: 0, emoji: 2 },
  portrait: { seed: 53, heart: 3, sparkle: 6, petal: 2, star: 2, cloud: 0, butterfly: 0, glow: 4, emoji: 0 },
  gift: { seed: 67, heart: 6, sparkle: 6, petal: 4, star: 4, cloud: 0, butterfly: 1, glow: 0, emoji: 4 },
  final: { seed: 79, heart: 7, sparkle: 6, petal: 2, star: 0, cloud: 0, butterfly: 0, glow: 6, emoji: 0 },
};

const heartColors = ['#ff78b7', '#ff9cc9', '#ffffff', '#e8c8ff'];
const sparkleColors = ['#fff0b8', '#ffffff', '#ffd6e8', '#ffe08a'];
const petalColors = ['#ffb6d5', '#ffd6e8', '#e8c8ff', '#ffc9b8'];
const emojis = ['🦋', '🌸', '✨', '🌷', '💕'];

export function BackgroundMagic({
  variant = 'bright',
  className = '',
}: {
  variant?: Variant;
  className?: string;
}) {
  const particles = useMemo<Particle[]>(() => {
    const recipe = recipes[variant];
    const rand = makeSeededRandom(recipe.seed);
    const list: Particle[] = [];

    const add = (kind: Particle['kind'], index: number, total: number) => {
      const slot = (index + rand() * 0.85) / Math.max(1, total);
      const left = 3 + ((slot + rand() * 0.14) % 1) * 92;
      const top = 6 + rand() * 90;
      const base = {
        kind,
        left,
        top,
        delay: -(rand() * 18),
        drift: (rand() - 0.5) * 110,
        rotate: (rand() - 0.5) * 80,
      };
      switch (kind) {
        case 'heart':
          list.push({
            ...base,
            size: 12 + rand() * 20,
            duration: 13 + rand() * 11,
            opacity: 0.3 + rand() * 0.35,
            color: heartColors[Math.floor(rand() * heartColors.length)],
          });
          break;
        case 'sparkle':
          list.push({
            ...base,
            size: 8 + rand() * 14,
            duration: 8 + rand() * 9,
            opacity: 0.45 + rand() * 0.4,
            color: sparkleColors[Math.floor(rand() * sparkleColors.length)],
          });
          break;
        case 'petal':
          list.push({
            ...base,
            size: 9 + rand() * 11,
            duration: 14 + rand() * 12,
            opacity: 0.35 + rand() * 0.35,
            color: petalColors[Math.floor(rand() * petalColors.length)],
          });
          break;
        case 'star':
          list.push({
            ...base,
            size: 7 + rand() * 9,
            duration: 9 + rand() * 10,
            opacity: 0.35 + rand() * 0.35,
            color: sparkleColors[Math.floor(rand() * sparkleColors.length)],
          });
          break;
        case 'cloud':
          list.push({
            ...base,
            top: 5 + rand() * 16,
            size: 74 + rand() * 56,
            duration: 38 + rand() * 22,
            opacity: 0.34 + rand() * 0.22,
            color: '#ffffff',
          });
          break;
        case 'butterfly':
          list.push({
            ...base,
            size: 18 + rand() * 10,
            duration: 18 + rand() * 12,
            opacity: 0.55 + rand() * 0.3,
            color: '#ff78b7',
            char: rand() > 0.45 ? '🦋' : '🌸',
          });
          break;
        case 'glow':
          list.push({
            ...base,
            size: 70 + rand() * 120,
            duration: 16 + rand() * 14,
            opacity: 0.16 + rand() * 0.2,
            color: rand() > 0.5 ? '#fff0b8' : '#ffd0e5',
          });
          break;
        case 'emoji':
          list.push({
            ...base,
            size: 16 + rand() * 10,
            duration: 16 + rand() * 10,
            opacity: 0.5 + rand() * 0.3,
            color: '#ffffff',
            char: emojis[Math.floor(rand() * emojis.length)],
          });
          break;
      }
    };

    (['heart', 'sparkle', 'petal', 'star', 'cloud', 'butterfly', 'glow', 'emoji'] as const).forEach((kind) => {
      const count = recipe[kind];
      for (let i = 0; i < count; i += 1) add(kind, i, count);
    });

    // Interleave kinds so no class of particle bunches in one area.
    return list.sort((a, b) => a.left - b.left);
  }, [variant]);

  return (
    <div className={`magic-layer magic-${variant} ${className}`} aria-hidden="true">
      {particles.map((particle, index) => {
        const style = {
          left: `${particle.left}%`,
          top: `${particle.top}%`,
          width: `${particle.size}px`,
          height: `${particle.size}px`,
          '--font-size': `${particle.size}px`,
          '--delay': `${particle.delay}s`,
          '--duration': `${particle.duration}s`,
          '--drift': `${particle.drift}px`,
          '--rotate': `${particle.rotate}deg`,
          '--opacity': particle.opacity,
        } as CSSProperties;

        if (particle.kind === 'heart') {
          return (
            <svg key={index} className="magic-particle magic-heart" style={style} viewBox="-18 -18 36 36">
              <path
                d="M0 13 C-16 2.5 -16 -9.5 -7 -12.8 C-2.7 -14 0 -11 0 -8 C0 -11 2.7 -14 7 -12.8 C16 -9.5 16 2.5 0 13 Z"
                fill={particle.color}
              />
            </svg>
          );
        }
        if (particle.kind === 'sparkle') {
          return (
            <svg key={index} className="magic-particle magic-sparkle" style={style} viewBox="0 0 24 24">
              <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={particle.color} />
            </svg>
          );
        }
        if (particle.kind === 'star') {
          return (
            <svg key={index} className="magic-particle magic-star" style={style} viewBox="0 0 24 24">
              <path d="M12 1.6 L14.6 8.3 L21.8 8.8 L16.2 13.4 L18 20.4 L12 16.6 L6 20.4 L7.8 13.4 L2.2 8.8 L9.4 8.3 Z" fill={particle.color} />
            </svg>
          );
        }
        if (particle.kind === 'cloud') {
          return (
            <span key={index} className="magic-particle magic-cloud" style={style}>
              <i />
              <i />
              <i />
            </span>
          );
        }
        if (particle.kind === 'petal') {
          return <span key={index} className="magic-particle magic-petal" style={{ ...style, background: particle.color }} />;
        }
        if (particle.kind === 'glow') {
          return <span key={index} className="magic-particle magic-glow" style={{ ...style, background: particle.color }} />;
        }
        return (
          <span key={index} className={`magic-particle magic-${particle.kind}`} style={style}>
            {particle.char}
          </span>
        );
      })}
    </div>
  );
}
