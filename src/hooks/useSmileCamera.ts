import { useCallback, useEffect, useRef, useState } from 'react';
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { asset } from '../utils/assets';
import { captureFrame, compressPhoto } from '../utils/snapshot';

type Phase = 'idle' | 'opening' | 'loading' | 'live' | 'preparing' | 'done' | 'error';
const absolute = (path: string) => new URL(asset(path), document.baseURI).href;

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
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [face, setFace] = useState(false);
  const [progress, setProgress] = useState(0);
  const [photo, setPhoto] = useState<Blob | null>(null);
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
    setFace(false);
    setProgress(0);
    let detector: FaceLandmarker | undefined;
    let stream: MediaStream | undefined;
    let animation = 0;
    let timer = 0;
    function release() {
      clearTimeout(timer);
      cancelAnimationFrame(animation);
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
      timer = window.setTimeout(() => fail('The smile detector took too long to load. Try again or skip.'), 150000);
      const pending = warming ?? createDetector();
      warming = undefined;
      const model = await pending;
      if (signal.aborted) {
        model.close();
        return;
      }
      detector = model;
      // Analyze a smaller, unmirrored copy. Capture still uses the original video.
      const input = document.createElement('canvas');
      const ctx = input.getContext('2d', { alpha: false });
      const holdMs = 550;
      setPhase('live');
      watchFrames();
      let lastFrame = -1;
      let lastRun = 0;
      let smooth = 0;
      let since = 0;
      let smilingFrames = 0;
      let errors = 0;
      const scan = (now: number) => {
        if (signal.aborted || !detector) return;
        if (video.readyState >= 2 && video.currentTime !== lastFrame && now - lastRun >= 90) {
          if (now - lastRun > 450) since = smooth = smilingFrames = 0;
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
            const shapes = result.faceBlendshapes[0]?.categories;
            const score = (side: string) => shapes?.find(s => s.categoryName === 'mouthSmile' + side)?.score ?? 0;
            const raw = (score('Left') + score('Right')) / 2;
            setFace(Boolean(shapes?.length));
            smooth = shapes?.length ? smooth * 0.55 + raw * 0.45 : 0;
            since = smooth >= 0.36 && raw >= 0.24 ? since || now : 0;
            smilingFrames = since ? smilingFrames + 1 : 0;
            const held = since ? now - since : 0;
            setProgress(Math.min(1, held / holdMs, smilingFrames / 4));
            if (held >= holdMs && smilingFrames >= 4) {
              const frame = captureFrame(video);
              release();
              setPhase('preparing');
              void compressPhoto(frame).then(blob => {
                if (signal.aborted) return;
                stop();
                setPhoto(blob);
                setPhase('done');
                onCapture();
              }).catch(() => fail('The photo didn’t come out. Try another smile?'));
              return;
            }
            errors = 0;
          } catch {
            since = smooth = smilingFrames = 0;
            if (++errors >= 3) return fail('The smile detector needs a fresh start. Try again or skip.');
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
  return { videoRef, start, stop, phase, error, face, progress, photo };
}
