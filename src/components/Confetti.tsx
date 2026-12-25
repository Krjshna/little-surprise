import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

type Mode = 'burst' | 'rain' | 'gentle';

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  spin: number;
  tilt: number;
  shape: 'ribbon' | 'circle' | 'heart';
  bornAt: number;
  life: number;
  wobble: number;
};

const defaultColors = ['#ff78b7', '#ffb6d5', '#e8c8ff', '#fff0b8', '#ffffff', '#ffa58c', '#d4558c'];

function drawHeart(ctx: CanvasRenderingContext2D, size: number) {
  const s = size / 18;
  ctx.beginPath();
  ctx.moveTo(0, 6 * s);
  ctx.bezierCurveTo(-10 * s, -2 * s, -8 * s, -10 * s, -2 * s, -9 * s);
  ctx.bezierCurveTo(-0.7 * s, -8.8 * s, 0, -8 * s, 0, -7 * s);
  ctx.bezierCurveTo(0, -8 * s, 0.7 * s, -8.8 * s, 2 * s, -9 * s);
  ctx.bezierCurveTo(8 * s, -10 * s, 10 * s, -2 * s, 0, 6 * s);
  ctx.fill();
}

export function Confetti({
  active,
  mode = 'burst',
  count,
  colors = defaultColors,
  originX = 0.5,
  originY = 0.45,
  durationMs,
  trigger = 0,
  className = '',
}: {
  active: boolean;
  mode?: Mode;
  count?: number;
  colors?: readonly string[];
  originX?: number;
  originY?: number;
  durationMs?: number;
  trigger?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(parent);

    const total = count ?? (mode === 'burst' ? 84 : mode === 'rain' ? 110 : 46);
    const lifeSpan = durationMs ?? (mode === 'burst' ? 2800 : mode === 'rain' ? 3600 : 3200);
    const now = performance.now();
    const origin = { x: width * originX, y: height * originY };
    const pieces: Piece[] = [];

    for (let i = 0; i < total; i += 1) {
      const shapeRoll = Math.random();
      const shape: Piece['shape'] = shapeRoll > 0.82 ? 'heart' : shapeRoll > 0.48 ? 'ribbon' : 'circle';
      const color = colors[Math.floor(Math.random() * colors.length)];
      if (mode === 'burst') {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.75;
        const speed = 260 + Math.random() * 560;
        pieces.push({
          x: origin.x + (Math.random() - 0.5) * 24,
          y: origin.y + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 80,
          size: 6 + Math.random() * 8,
          color,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 9,
          tilt: Math.random() * Math.PI,
          shape,
          bornAt: now + Math.random() * 100,
          life: lifeSpan * (0.72 + Math.random() * 0.3),
          wobble: Math.random() * Math.PI * 2,
        });
      } else {
        const gentle = mode === 'gentle';
        pieces.push({
          x: Math.random() * width,
          y: gentle ? height * (0.1 + Math.random() * 0.5) : -20 - Math.random() * height * 0.5,
          vx: (Math.random() - 0.5) * (gentle ? 22 : 44),
          vy: gentle ? 24 + Math.random() * 34 : 70 + Math.random() * 95,
          size: 5 + Math.random() * 7,
          color,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 3.5,
          tilt: Math.random() * Math.PI,
          shape,
          bornAt: now + Math.random() * (lifeSpan * 0.35),
          life: lifeSpan * (0.7 + Math.random() * 0.35),
          wobble: Math.random() * Math.PI * 2,
        });
      }
    }

    let raf = 0;
    let last = now;

    const draw = (time: number) => {
      const delta = Math.min(34, time - last) / 1000;
      last = time;
      ctx.clearRect(0, 0, width, height);

      let alive = 0;
      for (const piece of pieces) {
        if (time < piece.bornAt) {
          alive += 1;
          continue;
        }
        const age = time - piece.bornAt;
        if (age > piece.life) continue;
        alive += 1;
        piece.x += piece.vx * delta;
        piece.y += piece.vy * delta;
        if (mode === 'burst') {
          piece.vx *= 1 - 1.35 * delta;
          piece.vy += 430 * delta;
        } else {
          piece.vy += 14 * delta;
          piece.x += Math.sin(time / 700 + piece.wobble) * 26 * delta;
        }
        piece.rotation += piece.spin * delta;
        piece.wobble += delta * 2.2;

        const progress = age / piece.life;
        const alpha = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;
        if (alpha <= 0) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rotation);
        ctx.scale(1, 0.55 + Math.abs(Math.cos(piece.wobble)) * 0.45);
        ctx.fillStyle = piece.color;
        if (piece.shape === 'ribbon') {
          ctx.fillRect(-piece.size * 0.55, -piece.size * 0.28, piece.size * 1.1, piece.size * 0.56);
        } else if (piece.shape === 'heart') {
          drawHeart(ctx, piece.size * 1.45);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, piece.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (alive > 0) {
        raf = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [active, mode, count, colors, originX, originY, durationMs, trigger, reducedMotion]);

  if (reducedMotion) return null;

  return <canvas ref={canvasRef} className={`confetti-canvas ${className}`} aria-hidden="true" />;
}
