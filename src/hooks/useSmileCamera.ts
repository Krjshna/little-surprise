import { useCallback, useEffect, useRef, useState } from 'react';
import type { FaceLandmarker } from '@mediapipe/tasks-vision';

export type SmileCameraStatus = 'off' | 'starting' | 'live' | 'error';

/** The smile rating always shows a friendly number between 70 and 100. */
export const SMILE_MIN = 70;
export const SMILE_MAX = 100;
/** The rating the mission needs. */
export const SMILE_TARGET = 85;
/** How long the smile must hold before the mission passes. */
const HOLD_MS = 900;
const SMOOTHING = 0.4;

const WASM_DIR = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MODEL_URL = `${import.meta.env.BASE_URL}assets/models/face_landmarker.task`;

/**
 * Opens the front camera and rates the smile from 70 to 100.
 * The picture never leaves the device: frames go to the local model only.
 */
export function useSmileCamera(onReach: () => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(-1);
  const lastRunRef = useRef(0);
  const smoothRef = useRef(0);
  const holdStartRef = useRef(0);
  const reachedRef = useRef(false);
  const onReachRef = useRef(onReach);

  const [status, setStatus] = useState<SmileCameraStatus>('off');
  const [score, setScore] = useState(0);
  const [faceFound, setFaceFound] = useState(false);
  const [progress, setProgress] = useState(0);

  onReachRef.current = onReach;

  const stopCamera = useCallback(() => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    holdStartRef.current = 0;
    reachedRef.current = false;
    smoothRef.current = 0;
    lastTimeRef.current = -1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    const video = videoRef.current;
    if (video) video.srcObject = null;
    setFaceFound(false);
    setProgress(0);
    setScore(0);
  }, []);

  const loop = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker) return;

    const now = performance.now();
    if (video.currentTime !== lastTimeRef.current && now - lastRunRef.current > 110) {
      lastTimeRef.current = video.currentTime;
      lastRunRef.current = now;
      try {
        const result = landmarker.detectForVideo(video, now);
        const shapes = result.faceBlendshapes?.[0]?.categories ?? [];
        const hasFace = (result.faceLandmarks?.length ?? 0) > 0;
        setFaceFound(hasFace);

        if (hasFace && shapes.length) {
          const value = (name: string) =>
            shapes.find((shape) => shape.categoryName === name)?.score ?? 0;
          const raw = Math.min(1, Math.max(0, (value('mouthSmileLeft') + value('mouthSmileRight')) / 2));
          smoothRef.current = smoothRef.current * (1 - SMOOTHING) + raw * SMOOTHING;
          const next = Math.round(SMILE_MIN + smoothRef.current * (SMILE_MAX - SMILE_MIN));
          setScore(next);

          if (next >= SMILE_TARGET) {
            if (!holdStartRef.current) holdStartRef.current = now;
            const held = now - holdStartRef.current;
            setProgress(Math.min(1, held / HOLD_MS));
            if (held >= HOLD_MS && !reachedRef.current) {
              reachedRef.current = true;
              onReachRef.current();
            }
          } else {
            holdStartRef.current = 0;
            setProgress(0);
          }
        } else {
          setScore(0);
          holdStartRef.current = 0;
          setProgress(0);
        }
      } catch {
        // A single bad frame must never stop the scan.
      }
    }

    rafRef.current = window.requestAnimationFrame(loop);
  }, []);

  const start = useCallback(async () => {
    if (streamRef.current) return;
    setStatus('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('missing-video');
      video.srcObject = stream;
      await video.play();

      const { FaceLandmarker: Landmarker, FilesetResolver } = await import(
        '@mediapipe/tasks-vision'
      );
      const fileset = await FilesetResolver.forVisionTasks(WASM_DIR);
      landmarkerRef.current = await Landmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
      });

      setStatus('live');
      rafRef.current = window.requestAnimationFrame(loop);
    } catch {
      stopCamera();
      setStatus('error');
    }
  }, [loop, stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  return { videoRef, status, score, faceFound, progress, start, stop: stopCamera };
}
