// Keep one continuous timeline. Only the gain changes as the story unfolds.
export const musicConfig = {
  file: 'assets/audio/song.mp3',
  maxVolume: 0.65,
  cuePoints: {
    welcome: { volume: 0.36, fadeMs: 1000 },
    letter: { volume: 0.32, fadeMs: 800 },
    missions: { volume: 0.23, fadeMs: 600 },
    handHolding: { volume: 0.45, fadeMs: 1500 },
    memory: { volume: 0.43, fadeMs: 900 },
    portrait: { volume: 0.55, fadeMs: 2100 },
    sketch: { volume: 0.32, fadeMs: 1300 },
    gift: { volume: 0.26, fadeMs: 650 },
    final: { volume: 0.32, fadeMs: 1300 },
    finale: { volume: 0, fadeMs: 3400 },
  },
  sfx: {
    open: 'assets/audio/open-whoosh.mp3',
    pop: 'assets/audio/pop.mp3',
    sparkle: 'assets/audio/sparkle.mp3',
    gift: 'assets/audio/gift-pop.mp3',
  },
} as const;

export type MusicCueName = keyof typeof musicConfig.cuePoints;
export type SfxName = keyof typeof musicConfig.sfx;
