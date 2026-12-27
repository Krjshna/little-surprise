import { useCallback, useEffect, useRef, useState } from 'react';
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { asset } from '../utils/assets';
import { captureFrame, compressPhoto } from '../utils/snapshot';

type Phase = 'idle' | 'opening' | 'loading' | 'live' | 'manual' | 'preparing' | 'done' | 'error';
const absolute = (path: string) => new URL(asset(path), document.baseURI).href;

type Detection = ReturnType<FaceLandmarker['detectForVideo']>;
type Score = { kind: 'smile' | 'steady'; points: number };

// No model is needed for this bonus. Compare two tiny frames on the device
// and retain only the running average once the shutter is pressed.
function watchSteadiness(video: HTMLVideoElement, report: (score: Score) => void) {
  const sample = document.createElement('canvas');
  sample.width = 32;
  sample.height = 24;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  let previous: Uint8ClampedArray | undefined;
  let average: number | undefined;
  const check = () => {
    if (video.readyState < 2) return;
    ctx.drawImage(video, 0, 0, sample.width, sample.height);
    const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
    if (previous) {
      let change = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        change += Math.abs(pixels[i + 1] - previous[i + 1]);
      }
      const motion = change / (sample.width * sample.height);
      average = average === undefined ? motion : 0.65 * average + 0.35 * motion;
      report({ kind: 'steady', points: Math.max(1, 10 - Math.round(average / 4)) });
    }
    previous = pixels;
  };
  check();
  return window.setInterval(check, 200);
}

// Signed lift of the mouth corners relative to the upper lip, expressed in
// mouth widths. Using the line through both corners compensates for head tilt.
function smileSignal(result: Detection, width: number, height: number) {
  const points = result.faceLandmarks?.[0];
  const a = points?.[61], b = points?.[291], lip = points?.[13];
  if (!a || !b || !lip) return null;
  const dx = (b.x - a.x) * width;
  const dy = (b.y - a.y) * height;
  const span = dx * dx + dy * dy;
  if (span < 12 * 12) return null;
  const lift = (dx * (lip.y - a.y) * height - dy * (lip.x - a.x) * width) / span;
  if (!Number.isFinite(lift)) return null;
  const shapes = result.faceBlendshapes?.[0]?.categories;
  const left = shapes?.find(s => s.categoryName === 'mouthSmileLeft')?.score;
  const right = shapes?.find(s => s.categoryName === 'mouthSmileRight')?.score;
  const curve = Math.min(1, Math.max(0, lift / 0.12));
  // Some runtimes produce landmarks without the expression categories.
  if (left == null || right == null || !Number.isFinite(left + right)) {
    return lift >= 0.065 ? curve : 0;
  }
  const strength = (left + right) / 2;
  if (Math.min(left, right) < 0.2 || strength < 0.42) return 0;
  if (lift < 0.025 && strength < 0.68) return 0;
  return Math.max(strength, (strength + curve) / 2);
}

// The stock loader fetches the WASM only after it receives the face model.
// Fetch both static files together. No camera permission or frames are involved.
async function loadAssets() {
  const download = async (path: string) => {
    const response = await fetch(absolute(path), { cache: 'force-cache' });
    if (!response.ok) throw new Error('Detector unavailable');
    return response.blob();
  };
  return Promise.all([
    download('assets/models/face_landmarker.task'),
    download('mediapipe/wasm/vision_wasm_internal.wasm'),
  ]);
}

let assets: ReturnType<typeof loadAssets> | undefined;
export function prefetchDetector() {
  if (assets) return;
  const pending = loadAssets();
  assets = pending;
  void pending.catch(() => { if (assets === pending) assets = undefined; });
}

async function createDetector() {
  const [{ FaceLandmarker, FilesetResolver }, [model, wasm]] = await Promise.all([
    import('@mediapipe/tasks-vision'), assets ?? loadAssets(),
  ]);
  const files = await FilesetResolver.forVisionTasks(absolute('mediapipe/wasm'));
  const binary = URL.createObjectURL(wasm);
  try {
    return await FaceLandmarker.createFromOptions({ ...files, wasmBinaryPath: binary }, {
      baseOptions: { modelAssetBuffer: new Uint8Array(await model.arrayBuffer()), delegate: 'CPU' },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
    });
  } finally {
    URL.revokeObjectURL(binary);
  }
}

// Start the local runtime during the briefing. No media device is opened here.
let warming: Promise<FaceLandmarker> | undefined;
export function warmDetector() {
  if (warming) return;
  prefetchDetector();
  const pending = createDetector();
  warming = pending;
  void pending.catch(() => { if (warming === pending) warming = undefined; });
}
export function discardWarmDetector() {
  assets = undefined;
  const pending = warming;
  warming = undefined;
  void pending?.then(model => model.close(), () => {});
}

export function useSmileCamera(onCapture: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const session = useRef<AbortController | null>(null);
  const shutter = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [face, setFace] = useState(false);
  const [progress, setProgress] = useState(0);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [score, setScore] = useState<Score | null>(null);
  const [slow, setSlow] = useState(false);
  const stop = useCallback(() => {
    session.current?.abort();
    session.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  async function start() {
    stop();
    const video = videoRef.current;
    if (!video) return;
    const controller = new AbortController();
    session.current = controller;
    const { signal } = controller;
    setPhase('opening');
    setPhoto(null);
    setScore(null);
    setSlow(false);
    setFace(false);
    setProgress(0);
    let detector: FaceLandmarker | undefined;
    let stream: MediaStream | undefined;
    let animation = 0;
    let timer = 0;
    let steadinessTimer: number | undefined;
    let capturing = false;
    function release() {
      clearTimeout(timer);
      clearInterval(steadinessTimer);
      cancelAnimationFrame(animation);
      shutter.current = null;
      stream?.getTracks().forEach(track => track.stop());
      stream = undefined;
      if (video) video.srcObject = null;
      detector?.close();
      detector = undefined;
    }
    signal.addEventListener('abort', release, { once: true });
    function fail(reason: string) {
      if (signal.aborted) return;
      stop();
      setError(reason);
      setPhase('error');
    }
    const interrupted = () => fail('The camera paused. Try again when you’re ready.');
    function watchFrames() {
      clearTimeout(timer);
      timer = window.setTimeout(interrupted, 6500);
    }
    function offerManual(video: HTMLVideoElement) {
      if (steadinessTimer !== undefined || signal.aborted || capturing) return;
      steadinessTimer = watchSteadiness(video, rating => {
        if (capturing || signal.aborted) return;
        setScore(rating);
        shutter.current = () => void capture(video, rating);
      });
    }
    function manual(video: HTMLVideoElement) {
      if (signal.aborted || capturing) return;
      clearTimeout(timer);
      cancelAnimationFrame(animation);
      detector?.close();
      detector = undefined;
      offerManual(video);
      setPhase('manual');
    }
    async function capture(video: HTMLVideoElement, rating: Score) {
      if (signal.aborted || capturing) return;
      capturing = true;
      try {
        const frame = captureFrame(video);
        release();
        setPhase('preparing');
        const blob = await compressPhoto(frame);
        if (signal.aborted) return;
        stop();
        setScore(rating);
        setPhoto(blob);
        setPhase('done');
        onCapture();
      } catch {
        fail('The photo didn’t come out. Try another smile?');
      }
    }
    try {
      if (!isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        return fail('Open this link in Chrome or Safari to use the camera.');
      }
      warmDetector();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      if (signal.aborted) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const track = stream.getVideoTracks()[0];
      track.addEventListener('ended', interrupted, { signal });
      window.addEventListener('pagehide', interrupted, { signal });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && stream) interrupted();
      }, { signal });
      video.srcObject = stream;
      watchFrames();
      await video.play();
      if (signal.aborted) return;
      clearTimeout(timer);
      setPhase('loading');
      // On slow networks keep the live preview useful while loading continues.
      timer = window.setTimeout(() => { setSlow(true); offerManual(video); }, 8000);
      const pending = warming ?? createDetector();
      warming = undefined;
      const model = await pending.catch(() => null);
      if (!model) {
        assets = undefined;
        return manual(video);
      }
      if (signal.aborted || capturing) {
        model.close();
        return;
      }
      detector = model;
      clearInterval(steadinessTimer);
      steadinessTimer = undefined;
      shutter.current = null;
      setScore(null);
      // Analyze a smaller, unmirrored copy. Capture still uses the original video.
      const input = document.createElement('canvas');
      const ctx = input.getContext('2d', { alpha: false });
      const holdMs = 550;
      setPhase('live');
      watchFrames();
      let lastFrame = -1;
      let lastRun = 0;
      let total = 0;
      let since = 0;
      let smilingFrames = 0;
      let errors = 0;
      const scan = (now: number) => {
        if (signal.aborted || !detector) return;
        if (video.readyState >= 2 && video.currentTime !== lastFrame && now - lastRun >= 90) {
          if (now - lastRun > 450) since = total = smilingFrames = 0;
          lastFrame = video.currentTime;
          lastRun = now;
          watchFrames();
          try {
            const scale = 480 / Math.max(video.videoWidth, video.videoHeight);
            if (ctx && scale < 1) {
              const w = Math.round(video.videoWidth * scale);
              const h = Math.round(video.videoHeight * scale);
              if (input.width !== w || input.height !== h) {
                input.width = w;
                input.height = h;
              }
              ctx.drawImage(video, 0, 0, w, h);
            }
            const result = detector.detectForVideo(ctx && scale < 1 ? input : video, now);
            const strength = smileSignal(result, video.videoWidth, video.videoHeight);
            setFace(strength !== null);
            if (strength) {
              since ||= now;
              total += strength;
              smilingFrames++;
            } else {
              since = total = smilingFrames = 0;
            }
            const held = since ? now - since : 0;
            setProgress(Math.min(1, held / holdMs, smilingFrames / 4));
            if (held >= holdMs && smilingFrames >= 4) {
              // The game score reflects the entire held smile, not a single peak.
              void capture(video, { kind: 'smile', points: Math.min(10, Math.round(10 * total / smilingFrames)) });
              return;
            }
            errors = 0;
          } catch {
            since = total = smilingFrames = 0;
            setProgress(0);
            if (++errors >= 3) return manual(video);
          }
        }
        animation = requestAnimationFrame(scan);
      };
      animation = requestAnimationFrame(scan);
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'NotAllowedError') {
        fail('Camera access is off. You can allow it in site settings or skip.');
      } else if (!stream) {
        fail('Camera unavailable. Close other camera apps and try again, or skip.');
      } else {
        fail('The smile detector couldn’t start. Check your connection or skip this mission.');
      }
    }
  }
  return { videoRef, start, stop, phase, error, face, progress, photo, score, slow,
    takePhoto: () => shutter.current?.() };
}
