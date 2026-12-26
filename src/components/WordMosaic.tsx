import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { motion } from 'motion/react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { mosaicSettings } from '../config/mosaicWords';
import { asset } from '../utils/assets';
import { story } from '../config/story';
import {
  drawMosaicItem,
  drawMosaicPaper,
  type MosaicItem,
  type MosaicModel,
} from '../utils/mosaic';

type Phase = 'assembling' | 'revealed';
type Camera = { zoom: number; x: number; y: number };
type Point = { x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const WORD_FONT = `${mosaicSettings.fontWeight} ${mosaicSettings.fontSize}px Nunito, sans-serif`;
const DURATION = mosaicSettings.assemblyDurationMs;

/**
 * Canvas word-mosaic portrait with:
 * - a word-by-word assembly animation
 * - live vector rendering at every zoom level (never an enlarged bitmap)
 * - pinch, drag, double-tap, wheel and button zoom controls
 */
export function WordMosaic({
  model,
  reduced,
  onRevealedChange,
}: {
  model: MosaicModel;
  reduced: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>(reduced ? 'revealed' : 'assembling');
  const [zoomLabel, setZoomLabel] = useState(1);
  const [failed, setFailed] = useState(false);
  const phaseRef = useRef<Phase>(reduced ? 'revealed' : 'assembling');
  const onRevealedRef = useRef(onRevealedChange);
  onRevealedRef.current = onRevealedChange;

  const viewRef = useRef({ w: 0, h: 0, dpr: 1, base: 0.4 });
  const camRef = useRef<Camera>({ zoom: 1, x: 0, y: 0 });
  const zoomLabelRef = useRef(1);
  const startTimeRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const rafRef = useRef<number | null>(null);
  const frameRef = useRef<(now: number) => void>(() => undefined);
  const drawRef = useRef<() => void>(() => undefined);

  const pointersRef = useRef<Map<number, Point>>(new Map());
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
    moved: boolean;
    pinched: boolean;
    startedAt: number;
  } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldX: number;
    worldY: number;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const finishReveal = useCallback(() => {
    if (phaseRef.current === 'revealed') return;
    phaseRef.current = 'revealed';
    setPhase('revealed');
    onRevealedRef.current?.(true);
    drawRef.current();
  }, []);

  const drawFrame = useCallback(
    (now: number) => {
      const canvas = canvasRef.current;
      const view = viewRef.current;
      if (!canvas || view.w < 2 || view.h < 2) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setFailed(true);
        return;
      }

      const assembling = phaseRef.current === 'assembling';
      const elapsed = assembling ? Math.max(0, now - startTimeRef.current) : DURATION * 2;
      const localSeconds = elapsed / 1000;
      const zoomEase = assembling
        ? easeInOutCubic(clamp((elapsed - DURATION * 0.56) / (DURATION * 0.38), 0, 1))
        : 1;
      const assemblyZoom = 1 + (mosaicSettings.startZoom - 1) * (1 - zoomEase);
      const totalZoom = assembling ? assemblyZoom : camRef.current.zoom;
      const camX = assembling ? 0 : camRef.current.x;
      const camY = assembling ? 0 : camRef.current.y;
      const scale = view.base * totalZoom;

      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.save();
      ctx.translate(view.w / 2 + camX, view.h / 2 + camY);
      ctx.scale(scale, scale);
      ctx.translate(-model.width / 2, -model.height / 2);

      drawMosaicPaper(ctx, model.width, model.height);

      // World-space bounds of the visible part, with room for flying words.
      const left = model.width / 2 - (view.w / 2 + camX) / scale - 36;
      const right = model.width / 2 + (view.w / 2 - camX) / scale + 36;
      const top = model.height / 2 - (view.h / 2 + camY) / scale - 36;
      const bottom = model.height / 2 + (view.h / 2 - camY) / scale + 36;

      const isVisible = (item: MosaicItem) =>
        !(item.bx + item.bw < left || item.bx > right || item.by + item.bh < top || item.by > bottom);

      // Pass 1: settled small words. One font is reused for speed.
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = WORD_FONT;
      // Sample the original colours inside each glyph, including across long words.
      // All spaces between letters show the paper.
      const ink = ctx.createPattern(model.ink, 'no-repeat');
      ink?.setTransform(new DOMMatrix().scale(model.width / model.ink.width, model.height / model.ink.height));
      if (ink) ctx.fillStyle = ctx.strokeStyle = ink;
      ctx.lineWidth = 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, model.width, model.height);
      ctx.clip();
      for (const item of model.items) {
        if (item.kind !== 'word' || !isVisible(item)) continue;
        if (assembling) {
          const progress = (localSeconds - item.delay) / item.duration;
          if (progress < 1) continue;
        }
        ctx.globalAlpha = item.alpha;
        if (!ink) ctx.fillStyle = item.color;
        if (ink && !assembling && totalZoom < 2.5) ctx.strokeText(item.text, item.x, item.y);
        ctx.fillText(item.text, item.x, item.y);
      }
      ctx.restore();

      // Pass 2: words still flying to their places.
      if (assembling) {
        for (const item of model.items) {
          if (item.kind !== 'word' || !isVisible(item)) continue;
          const raw = (localSeconds - item.delay) / item.duration;
          if (raw <= 0 || raw >= 1) continue;
          const eased = easeOutCubic(raw);
          const curveX = Math.sin(Math.PI * raw) * Math.cos((item.id % 13) * 1.71) * 46;
          const curveY = Math.sin(Math.PI * raw) * Math.sin((item.id % 11) * 1.37) * 36;
          const x = lerp(item.startX, item.x, eased) + curveX;
          const y = lerp(item.startY, item.y, eased) + curveY;
          const rotation = item.startRotation * (1 - eased);
          const itemScale = 1 + (item.startScale - 1) * (1 - eased);
          drawMosaicItem(ctx, item, Math.min(1, raw * 2.8), x, y, rotation, itemScale);
        }
      }

      // Pass 3: large paper notes. They settle last and stay readable.
      for (const item of model.items) {
        if (item.kind !== 'featured' || !isVisible(item)) continue;
        let alphaScale = 1;
        let x = item.x;
        let y = item.y;
        let rotation = 0;
        let itemScale = 1;
        if (assembling) {
          const raw = (localSeconds - item.delay) / item.duration;
          if (raw <= 0) continue;
          if (raw < 1) {
            const eased = easeOutCubic(raw);
            const curve = Math.sin(Math.PI * raw) * 26;
            x = lerp(item.startX, item.x, eased) + curve;
            y = lerp(item.startY, item.y, eased) - curve * 0.6;
            rotation = item.startRotation * (1 - eased);
            itemScale = 1 + (item.startScale - 1) * (1 - eased);
            alphaScale = Math.min(1, raw * 2.4);
          }
        }
        drawMosaicItem(ctx, item, alphaScale, x, y, rotation, itemScale);
      }

      ctx.restore();
    },
    [model],
  );

  drawRef.current = () => drawFrame(performance.now());

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame((now) => frameRef.current(now));
  }, []);

  frameRef.current = (now: number) => {
    rafRef.current = null;
    if (phaseRef.current === 'assembling') {
      const elapsed = now - startTimeRef.current;
      if (elapsed >= DURATION) {
        finishReveal();
        return;
      }
      drawFrame(now);
      rafRef.current = requestAnimationFrame((next) => frameRef.current(next));
      return;
    }
    drawFrame(now);
  };

  // Resize handling with a capped device pixel ratio.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, mosaicSettings.dprLimit);
      const w = rect.width;
      const h = rect.height;
      const nextW = Math.round(w * dpr);
      const nextH = Math.round(h * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH || viewRef.current.dpr !== dpr) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      viewRef.current = {
        w,
        h,
        dpr,
        base: Math.min(w / model.width, h / model.height) * 0.962,
      };
      drawRef.current();
    };

    resize();
    if (!window.ResizeObserver) { setFailed(true); return; }
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    window.addEventListener('orientationchange', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('orientationchange', resize);
    };
  }, [model]);

  // Start the assembly animation (or show the finished portrait for reduced motion).
  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    camRef.current = { zoom: 1, x: 0, y: 0 };
    zoomLabelRef.current = 1;
    setZoomLabel(1);
    pointersRef.current.clear();
    panRef.current = null;
    pinchRef.current = null;
    lastTapRef.current = null;

    if (reduced) {
      phaseRef.current = 'revealed';
      setPhase('revealed');
      onRevealedRef.current?.(true);
      drawRef.current();
      return;
    }

    phaseRef.current = 'assembling';
    setPhase('assembling');
    onRevealedRef.current?.(false);
    startTimeRef.current = performance.now();
    scheduleDraw();

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [model, reduced, scheduleDraw]);

  // Stop any pending animation frame on unmount.
  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    },
    [],
  );

  const clampCamera = useCallback(
    (camera: Camera): Camera => {
      const view = viewRef.current;
      const zoom = clamp(camera.zoom, 1, mosaicSettings.maxZoom);
      if (zoom <= 1.002) return { zoom: 1, x: 0, y: 0 };
      const scale = view.base * zoom;
      const maxX = Math.max(0, (model.width * scale - view.w) / 2 + 12);
      const maxY = Math.max(0, (model.height * scale - view.h) / 2 + 12);
      return {
        zoom,
        x: clamp(camera.x, -maxX, maxX),
        y: clamp(camera.y, -maxY, maxY),
      };
    },
    [model.height, model.width],
  );

  const setCamera = useCallback(
    (camera: Camera) => {
      const next = clampCamera(camera);
      camRef.current = next;
      const rounded = Math.round(next.zoom * 100) / 100;
      if (Math.abs(rounded - zoomLabelRef.current) >= 0.02 || (next.zoom === 1 && zoomLabelRef.current !== 1)) {
        zoomLabelRef.current = rounded;
        setZoomLabel(rounded);
      }
      scheduleDraw();
    },
    [clampCamera, scheduleDraw],
  );

  const resetView = useCallback(() => {
    lastTapRef.current = null;
    setCamera({ zoom: 1, x: 0, y: 0 });
  }, [setCamera]);

  const zoomTo = useCallback(
    (targetZoom: number, focalX?: number, focalY?: number) => {
      const view = viewRef.current;
      const camera = camRef.current;
      const zoom = clamp(targetZoom, 1, mosaicSettings.maxZoom);
      if (zoom <= 1.002) {
        setCamera({ zoom: 1, x: 0, y: 0 });
        return;
      }
      const fx = focalX ?? view.w / 2;
      const fy = focalY ?? view.h / 2;
      const oldScale = view.base * camera.zoom;
      const newScale = view.base * zoom;
      const worldX = (fx - view.w / 2 - camera.x) / oldScale + model.width / 2;
      const worldY = (fy - view.h / 2 - camera.y) / oldScale + model.height / 2;
      setCamera({
        zoom,
        x: fx - view.w / 2 - (worldX - model.width / 2) * newScale,
        y: fy - view.h / 2 - (worldY - model.height / 2) * newScale,
      });
    },
    [model.height, model.width, setCamera],
  );

  const zoomIn = useCallback(() => {
    zoomTo(camRef.current.zoom * 1.45);
  }, [zoomTo]);

  const zoomOut = useCallback(() => {
    zoomTo(camRef.current.zoom / 1.45);
  }, [zoomTo]);

  const skipAssembly = useCallback(() => {
    finishReveal();
  }, [finishReveal]);

  // Mouse wheel zoom (Ctrl is not required on the portrait stage).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      if (phaseRef.current !== 'revealed') return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
      zoomTo(camRef.current.zoom * factor, event.clientX - rect.left, event.clientY - rect.top);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  const startPinch = () => {
    const points = Array.from(pointersRef.current.values());
    if (points.length < 2) return;
    const view = viewRef.current;
    const camera = camRef.current;
    const startDist = Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y));
    const centerX = (points[0].x + points[1].x) / 2;
    const centerY = (points[0].y + points[1].y) / 2;
    const scale = view.base * camera.zoom;
    pinchRef.current = {
      startDist,
      startZoom: camera.zoom,
      worldX: (centerX - view.w / 2 - camera.x) / scale + model.width / 2,
      worldY: (centerY - view.h / 2 - camera.y) / scale + model.height / 2,
    };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'revealed') return;
    event.preventDefault();
    const canvas = event.currentTarget;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* Some older browsers do not support pointer capture. */
    }
    const rect = canvas.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    pointersRef.current.set(event.pointerId, point);

    if (pointersRef.current.size === 1) {
      panRef.current = {
        pointerId: event.pointerId,
        startX: point.x,
        startY: point.y,
        camX: camRef.current.x,
        camY: camRef.current.y,
        moved: false,
        pinched: false,
        startedAt: performance.now(),
      };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      if (panRef.current) {
        panRef.current.pinched = true;
        panRef.current.moved = true;
      }
      // A double-tap detection should not fire at the end of a pinch.
      lastTapRef.current = null;
      startPinch();
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'revealed') return;
    const existing = pointersRef.current.get(event.pointerId);
    if (!existing) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    pointersRef.current.set(event.pointerId, point);

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const points = Array.from(pointersRef.current.values());
      const pinch = pinchRef.current;
      const view = viewRef.current;
      const dist = Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y));
      const centerX = (points[0].x + points[1].x) / 2;
      const centerY = (points[0].y + points[1].y) / 2;
      const zoom = clamp(pinch.startZoom * (dist / pinch.startDist), 1, mosaicSettings.maxZoom);
      const scale = view.base * zoom;
      setCamera({
        zoom,
        x: centerX - view.w / 2 - (pinch.worldX - model.width / 2) * scale,
        y: centerY - view.h / 2 - (pinch.worldY - model.height / 2) * scale,
      });
      return;
    }

    const pan = panRef.current;
    if (pointersRef.current.size === 1 && pan && pan.pointerId === event.pointerId && !pan.pinched) {
      const dx = point.x - pan.startX;
      const dy = point.y - pan.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) pan.moved = true;
      setCamera({
        zoom: camRef.current.zoom,
        x: pan.camX + dx,
        y: pan.camY + dy,
      });
    }
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLCanvasElement>, cancelled = false) => {
    const point = pointersRef.current.get(event.pointerId);
    if (!point) return;
    pointersRef.current.delete(event.pointerId);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* Ignore release errors. */
    }

    if (pointersRef.current.size === 1) {
      // Keep dragging smoothly with the remaining finger after a pinch.
      const remaining = Array.from(pointersRef.current.entries())[0];
      pinchRef.current = null;
      panRef.current = {
        pointerId: remaining[0],
        startX: remaining[1].x,
        startY: remaining[1].y,
        camX: camRef.current.x,
        camY: camRef.current.y,
        moved: true,
        pinched: true,
        startedAt: performance.now(),
      };
      return;
    }

    if (pointersRef.current.size > 0) return;

    const pan = panRef.current;
    panRef.current = null;
    pinchRef.current = null;
    if (cancelled || !pan || pan.moved || pan.pinched) {
      if (cancelled) lastTapRef.current = null;
      return;
    }
    if (performance.now() - pan.startedAt > 650) return;
    if (phaseRef.current !== 'revealed') return;

    const now = performance.now();
    const last = lastTapRef.current;
    lastTapRef.current = null;
    if (last && now - last.time < 320 && Math.hypot(point.x - last.x, point.y - last.y) < 32) {
      if (camRef.current.zoom > 1.15) {
        resetView();
      } else {
        zoomTo(mosaicSettings.doubleTapZoom, point.x, point.y);
      }
      return;
    }
    lastTapRef.current = { time: now, x: point.x, y: point.y };
  };

  // Space key resets the view for keyboard users when the stage has focus.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'revealed') return;
    if (event.key === '0' || event.key === 'Home') {
      event.preventDefault();
      resetView();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomIn();
    } else if (event.key === '-') {
      event.preventDefault();
      zoomOut();
    }
  };

  const text = story.portrait;

  useEffect(() => {
    if (failed) onRevealedRef.current?.(true);
  }, [failed]);

  if (failed) {
    return (
      <img className="mosaic-fallback" src={asset('assets/images/word-portrait.webp')} alt="A portrait made of tiny words." />
    );
  }

  return (
    <div className="mosaic-root">
      <div className={`mosaic-viewport ${phase === 'revealed' ? 'is-revealed' : 'is-assembling'}`} ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="mosaic-canvas"
          tabIndex={0}
          role="img"
          aria-label={`Word mosaic portrait of Shanika, made from ${model.wordCount} words and messages. Zoom in with the buttons, pinch, double-tap, or the mouse wheel. Drag to explore.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => handlePointerEnd(event)}
          onPointerCancel={(event) => handlePointerEnd(event, true)}
          onLostPointerCapture={(event) => handlePointerEnd(event, true)}
          onKeyDown={handleKeyDown}
        />

        <span className="mosaic-vignette" aria-hidden="true" />

        {phase === 'revealed' && (
          <div className="mosaic-sparkles" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, index) => (
              <span key={index} style={{ ['--i' as string]: index }}>
                ✦
              </span>
            ))}
          </div>
        )}

        {phase === 'assembling' && (
          <div className="mosaic-assembly-bar">
            <span className="mosaic-assembly-pill">
              <i aria-hidden="true" />
              {model.wordCount.toLocaleString('en-IN')} words settling in...
            </span>
            <button type="button" className="btn-skip" onClick={skipAssembly}>
              {text.skip}
            </button>
          </div>
        )}

        {phase === 'revealed' && (
          <div className="mosaic-controls" role="group" aria-label="Portrait zoom controls">
            <button type="button" onClick={zoomOut} aria-label={text.zoomOut} title={text.zoomOut}>
              <Minus size={17} strokeWidth={2.8} aria-hidden="true" />
            </button>
            <span className="mosaic-zoom-label" aria-live="polite">
              {zoomLabel.toFixed(1)}×
            </span>
            <button type="button" onClick={zoomIn} aria-label={text.zoomIn} title={text.zoomIn}>
              <Plus size={17} strokeWidth={2.8} aria-hidden="true" />
            </button>
            <button type="button" className="mosaic-reset" onClick={resetView} aria-label={text.reset} title={text.reset}>
              <Maximize2 size={15} strokeWidth={2.6} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        )}

        {phase === 'assembling' && (
          <motion.span
            className="mosaic-first-floater"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            aria-hidden="true"
          >
            💗
          </motion.span>
        )}
      </div>
    </div>
  );
}
