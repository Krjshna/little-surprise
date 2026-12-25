/**
 * Music configuration.
 *
 * The selected song is "Until I Found You" by Stephen Sanchez.
 * The real recording is not included because it needs a licence.
 * The site ships with an original, legally usable instrumental placeholder.
 *
 * To use a licensed recording:
 * 1. Put the audio file at `public/assets/audio/until-i-found-you.mp3`.
 * 2. Set `usingPlaceholder` to false.
 * 3. Listen to the real track and update `cuePoints` (in seconds) in this file.
 *
 * A missing or broken file never breaks the site. Music is always optional.
 */
export const musicConfig = {
  selectedSong: 'Until I Found You',
  artist: 'Stephen Sanchez',
  usingPlaceholder: true,
  placeholderTitle: 'A Little Something (original instrumental)',
  placeholderLicense:
    'Original instrumental generated for this project. No third-party recording is used.',
  placeholderFile: 'assets/audio/placeholder-instrumental.mp3',
  licensedFile: 'assets/audio/until-i-found-you.mp3',
  maxVolume: 0.72,
  fadeMs: 900,
  /**
   * Cue points are for the 90 second placeholder.
   * Replace these values after inspecting the duration and structure of the
   * licensed recording. Do not copy these times to a different audio file.
   */
  cuePoints: {
    welcome: { start: 0, volume: 0.34, fadeMs: 700 },
    letter: { start: 2, volume: 0.26, fadeMs: 700 },
    missions: { start: 8, volume: 0.08, fadeMs: 450 },
    handHolding: { start: 21, volume: 0.44, fadeMs: 1300 },
    memory: { start: 28, volume: 0.5, fadeMs: 1000 },
    portrait: { start: 45, volume: 0.68, fadeMs: 1400, highlight: true },
    sketch: { start: 57, volume: 0.58, fadeMs: 1000 },
    gift: { start: 60, volume: 0.2, fadeMs: 500 },
    final: { start: 62, volume: 0.4, fadeMs: 1100 },
    finale: { volume: 0, fadeMs: 3000 },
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
