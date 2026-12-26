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
  const chosen = useRef(false);
  const gain = useRef<GainNode | null>(null);

  const [musicOn, setMusicOn] = useState(false);
  const [muted, setMuted] = useState(false);

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio(asset(musicConfig.file));
    audio.preload = 'auto';
    audio.loop = true;
    // iOS can ignore media-element volume. Use a gain node where available.
    try {
      const context = new AudioContext();
      const node = context.createGain();
      node.gain.value = 0;
      context.createMediaElementSource(audio).connect(node).connect(context.destination);
      gain.current = node;
    } catch {
      audio.volume = 0;
    }
    audio.addEventListener('error', () => {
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
        from: gain.current?.gain.value ?? audio.volume,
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
        if (gain.current) gain.current.gain.value = clamp01(volume);
        else current.volume = clamp01(volume);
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
    (cueName: MusicCueName) => {
      if (!audioRef.current || !musicOnRef.current) return;
      const cue = musicConfig.cuePoints[cueName];
      targetVolumeRef.current = mutedRef.current ? 0 : clamp01(cue.volume * musicConfig.maxVolume);
      runFade(targetVolumeRef.current, cue.fadeMs);
    },
    [runFade],
  );

  // Called when the scene changes. Cue points stay configurable in music.ts.
  useEffect(() => {
    if (!musicOnRef.current) return;
    applyCue(cue);
  }, [cue, applyCue]);

  const toggleMusic = useCallback(async () => {
    chosen.current = true;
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
    try {
      const context = gain.current?.context as AudioContext | undefined;
      if (context) void context.resume().catch(() => {});
      applyCue(cue);
      await audio.play();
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
      if (gain.current) void (gain.current.context as AudioContext).close();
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
    startOnOpen: () => { if (!chosen.current) void toggleMusic(); },
    toggleMute,
    playSfx,
    fadeOutMusic,
  };
}
