import { useCallback, useEffect, useRef, useState } from 'react';
import { musicConfig, type MusicCueName, type SfxName } from '../config/music';
import { asset } from '../utils/assets';

type Fade = {
  from: number;
  to: number;
  startedAt: number;
  duration: number;
  then?: () => void;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/**
 * One persistent audio element keeps the music smooth across scenes.
 * Audio is created lazily and only starts after a direct user tap.
 */
export function useAudio(cue: MusicCueName) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfxRef = useRef<Partial<Record<SfxName, HTMLAudioElement>>>({});
  const fadeRef = useRef<Fade | null>(null);
  const rafRef = useRef<number | null>(null);
  const musicOnRef = useRef(false);
  const mutedRef = useRef(false);
  const targetVolumeRef = useRef(0);
  const startedRef = useRef(false);

  const [musicOn, setMusicOn] = useState(false);
  const [muted, setMuted] = useState(false);

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio(asset(musicConfig.usingPlaceholder ? musicConfig.placeholderFile : musicConfig.licensedFile));
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0;
    audio.addEventListener('error', () => {
      // A missing licensed file must never break the story.
      setMusicOn(false);
      musicOnRef.current = false;
    });
    audioRef.current = audio;
    return audio;
  }, []);

  const stopFadeLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runFade = useCallback(
    (to: number, duration: number, then?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      stopFadeLoop();
      fadeRef.current = {
        from: audio.volume,
        to: clamp01(to),
        startedAt: performance.now(),
        duration: Math.max(1, duration),
        then,
      };
      const tick = (now: number) => {
        const fade = fadeRef.current;
        const current = audioRef.current;
        if (!fade || !current) return;
        const progress = clamp01((now - fade.startedAt) / fade.duration);
        // Smoothstep makes the level change gentle at both ends.
        const eased = progress * progress * (3 - 2 * progress);
        const volume = fade.from + (fade.to - fade.from) * eased;
        current.volume = clamp01(volume);
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          fadeRef.current = null;
          fade.then?.();
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [stopFadeLoop],
  );

  const playSfx = useCallback((name: SfxName) => {
    if (!musicOnRef.current || mutedRef.current) return;
    try {
      const src = asset(musicConfig.sfx[name]);
      const el = new Audio(src);
      sfxRef.current[name] = el;
      el.volume = 0.42;
      void el.play().catch(() => {
        /* Sound effects are optional. */
      });
      // Avoid a large cache of finished one-shot players.
      el.addEventListener('ended', () => {
        if (sfxRef.current[name] === el) delete sfxRef.current[name];
      });
    } catch {
      /* Sound effects are optional. */
    }
  }, []);

  const fadeOutMusic = useCallback(
    (duration = musicConfig.cuePoints.finale.fadeMs) => {
      const audio = audioRef.current;
      if (!audio) return;
      targetVolumeRef.current = 0;
      runFade(0, duration, () => {
        musicOnRef.current = false;
        setMusicOn(false);
        audioRef.current?.pause();
      });
    },
    [runFade],
  );

  const applyCue = useCallback(
    (cueName: MusicCueName, forceRestart = false) => {
      const audio = audioRef.current;
      if (!audio || !musicOnRef.current) return;
      const cue = musicConfig.cuePoints[cueName] as {
        start?: number;
        volume: number;
        fadeMs?: number;
        highlight?: boolean;
      };
      targetVolumeRef.current = mutedRef.current ? 0 : clamp01(cue.volume * musicConfig.maxVolume);
      // Move to a cue point only when it is far from the current position.
      // This avoids restarting the song on every small scene change.
      if (typeof cue.start === 'number') {
        const duration = Number.isFinite(audio.duration) ? audio.duration : 90;
        const targetStart = Math.max(0, Math.min(cue.start, Math.max(0, duration - 2)));
        const tooFar = forceRestart || !startedRef.current || Math.abs(audio.currentTime - targetStart) > 2.2;
        if (tooFar) {
          try {
            audio.currentTime = targetStart;
            startedRef.current = true;
          } catch {
            /* Metadata may not be ready yet; playback will continue from the start. */
          }
        }
      }
      runFade(targetVolumeRef.current, cue.fadeMs ?? musicConfig.fadeMs);
    },
    [runFade],
  );

  // Called when the scene changes. Cue points stay configurable in music.ts.
  useEffect(() => {
    if (!musicOnRef.current) return;
    applyCue(cue);
  }, [cue, applyCue]);

  const toggleMusic = useCallback(async () => {
    const audio = ensureAudio();
    if (musicOnRef.current) {
      musicOnRef.current = false;
      setMusicOn(false);
      runFade(0, 320, () => {
        if (!musicOnRef.current) audio.pause();
      });
      return;
    }

    // Start playing directly inside the user's tap.
    musicOnRef.current = true;
    setMusicOn(true);
    const cueConfig = musicConfig.cuePoints[cue] as { volume: number };
    targetVolumeRef.current = mutedRef.current ? 0 : Math.max(0.16, cueConfig.volume * musicConfig.maxVolume);
    try {
      await audio.play();
      startedRef.current = true;
      applyCue(cue, false);
    } catch {
      musicOnRef.current = false;
      setMusicOn(false);
    }
  }, [applyCue, cue, ensureAudio, runFade]);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    if (!musicOnRef.current) return;
    const cueConfig = musicConfig.cuePoints[cue] as { volume: number; fadeMs?: number };
    targetVolumeRef.current = mutedRef.current
      ? 0
      : clamp01(cueConfig.volume * musicConfig.maxVolume);
    runFade(targetVolumeRef.current, 350);
  }, [cue, runFade]);

  // Preload tiny sound effects on desktop and mobile without starting them.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      (Object.keys(musicConfig.sfx) as SfxName[]).forEach((name) => {
        const el = new Audio();
        el.preload = 'auto';
        el.src = asset(musicConfig.sfx[name]);
      });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      stopFadeLoop();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      Object.values(sfxRef.current).forEach((el) => el?.pause());
    };
  }, [stopFadeLoop]);

  return {
    musicOn,
    muted,
    toggleMusic,
    toggleMute,
    playSfx,
    fadeOutMusic,
  };
}
