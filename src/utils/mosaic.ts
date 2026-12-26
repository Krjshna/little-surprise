import {
  featuredPhrases,
  mosaicSettings,
  mosaicTokens,
  type FeaturedPhrase,
} from '../config/mosaicWords';
import { asset } from './assets';

export type MosaicItem = {
  id: number;
  kind: 'word' | 'featured';
  x: number;
  y: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
  alpha: number;
  // Word fields
  text: string;
  width: number;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  color: string;
  // Featured card fields
  lines: string[];
  cardWidth: number;
  cardHeight: number;
  background: string;
  rotate: number;
  tapeColor: string;
  padX: number;
  padY: number;
  lineHeight: number;
  // Assembly animation fields
  startX: number;
  startY: number;
  delay: number;
  duration: number;
  startRotation: number;
  startScale: number;
};

export type MosaicModel = {
  width: number;
  height: number;
  items: MosaicItem[];
  ink: HTMLCanvasElement;
  wordCount: number;
};

let modelPromise: Promise<MosaicModel> | null = null;

/** Load and cache the portrait model. The work is done only once per visit. */
export function loadMosaicModel(): Promise<MosaicModel> {
  if (!modelPromise) {
    modelPromise = buildMosaicModel().catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

/** Start fetching the photo and fonts while earlier scenes are on screen. */
export function prefetchMosaic(): void {
  const image = new Image();
  image.decoding = 'async';
  image.src = asset('assets/images/shanika-photo.webp');
  if (typeof document !== 'undefined' && document.fonts) {
    void document.fonts.load('900 16px Nunito').catch(() => undefined);
    void document.fonts.load('700 24px Caveat').catch(() => undefined);
    void document.fonts.load('700 18px Quicksand').catch(() => undefined);
  }
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  if (image.decode) {
    try {
      await image.decode();
      return image;
    } catch {
      /* Fall back to the load event below. */
    }
  }
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Could not load ${src}`));
  });
  return image;
}

async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('900 16px Nunito'),
      document.fonts.load('700 24px Caveat'),
      document.fonts.load('700 18px Quicksand'),
    ]);
    await document.fonts.ready;
  } catch {
    /* System fallbacks still produce a valid portrait. */
  }
}

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rr:
        h = (gg - bb) / d + (gg < bb ? 6 : 0);
        break;
      case gg:
        h = (bb - rr) / d + 2;
        break;
      default:
        h = (rr - gg) / d + 4;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Turn a sampled pixel into a word colour.
 * Mid-tones gain a little contrast and saturation. Very pale wall pixels
 * move toward the paper colour so the face and hair stand out.
 */
function styleColor(r: number, g: number, b: number): { color: string; alpha: number } {
  const [h, s, l0] = rgbToHsl(r, g, b);
  const l = clamp(0.5 + (l0 - 0.5) * 1.14, 0, 1);
  const sat = clamp(s * 1.14, 0, 1);
  let [rr, gg, bb] = hslToRgb(h, sat, l);
  let alpha = 0.95;

  if (l > 0.77) {
    // Pale background: keep it quiet so the portrait silhouette reads clearly.
    const mix = clamp((l - 0.77) / 0.16, 0, 1) * 0.62;
    rr = Math.round(rr + (255 - rr) * mix);
    gg = Math.round(gg + (247 - gg) * mix);
    bb = Math.round(bb + (243 - bb) * mix);
    alpha = 0.92 - mix * 0.2;
  } else if (l < 0.24) {
    alpha = 1;
  }

  return { color: `rgb(${rr}, ${gg}, ${bb})`, alpha };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  maxWidth: number,
): string[] {
  ctx.save();
  ctx.font = font;
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.split(' ');
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  ctx.restore();
  return lines;
}

function fontForFeatured(phrase: FeaturedPhrase): string {
  return phrase.font === 'hand'
    ? `700 ${phrase.fontSize}px Caveat, "Segoe Print", cursive`
    : `700 ${phrase.fontSize}px Quicksand, Nunito, sans-serif`;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function makeStartPosition(
  rand: () => number,
  width: number,
  height: number,
  index: number,
): { startX: number; startY: number } {
  if (index < 26) {
    // The first floating words drift in from nearby, so the scene starts gently.
    const angle = rand() * Math.PI * 2;
    const radius = 0.42 + rand() * 0.35;
    return {
      startX: width / 2 + Math.cos(angle) * width * radius,
      startY: height / 2 + Math.sin(angle) * height * radius * 0.72,
    };
  }
  const side = Math.floor(rand() * 4);
  const spread = 120 + rand() * 330;
  switch (side) {
    case 0:
      return { startX: -spread, startY: rand() * height };
    case 1:
      return { startX: width + spread, startY: rand() * height };
    case 2:
      return { startX: rand() * width, startY: -spread };
    default:
      return { startX: rand() * width, startY: height + spread };
  }
}

async function buildMosaicModel(): Promise<MosaicModel> {
  const [image] = await Promise.all([
    loadImage(asset('assets/images/shanika-photo.webp')),
    waitForFonts(),
  ]);

  const W = mosaicSettings.logicalWidth;
  const H = Math.round(W * (image.naturalHeight / image.naturalWidth));
  const rand = mulberry32(0x5a4e494b);

  const analysisWidth = image.naturalWidth;
  const analysisHeight = Math.max(1, Math.round(analysisWidth * (image.naturalHeight / image.naturalWidth)));
  const analysis = document.createElement('canvas');
  analysis.width = analysisWidth;
  analysis.height = analysisHeight;
  const analysisCtx = analysis.getContext('2d', { willReadFrequently: true });
  if (!analysisCtx) throw new Error('Canvas is not available in this browser.');
  analysisCtx.drawImage(image, 0, 0, analysisWidth, analysisHeight);
  const sample = analysisCtx.getImageData(0, 0, analysisWidth, analysisHeight);
  const pixels = sample.data;

  const sampleAverage = (nx0: number, ny0: number, nx1: number, ny1: number): [number, number, number] => {
    const x0 = clamp(Math.floor(nx0 * analysisWidth), 0, analysisWidth - 1);
    const x1 = clamp(Math.ceil(nx1 * analysisWidth), x0 + 1, analysisWidth);
    const y0 = clamp(Math.floor(ny0 * analysisHeight), 0, analysisHeight - 1);
    const y1 = clamp(Math.ceil(ny1 * analysisHeight), y0 + 1, analysisHeight);
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    const stepX = Math.max(1, Math.floor((x1 - x0) / 4));
    const stepY = Math.max(1, Math.floor((y1 - y0) / 3));
    for (let y = y0; y < y1; y += stepY) {
      for (let x = x0; x < x1; x += stepX) {
        const i = (y * analysisWidth + x) * 4;
        r += pixels[i];
        g += pixels[i + 1];
        b += pixels[i + 2];
        count += 1;
      }
    }
    if (!count) return [255, 240, 230];
    return [r / count, g / count, b / count];
  };

  // Measuring canvas so text widths match the final rendering exactly.
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) throw new Error('Canvas is not available in this browser.');

  const { fontSize, fontWeight, rowHeight, wordGap, weight } = mosaicSettings;
  const wordFont = `${fontWeight} ${fontSize}px Nunito, sans-serif`;
  measureCtx.font = wordFont;

  const widthCache = new Map<string, number>();
  const measureWord = (text: string): number => {
    const cached = widthCache.get(text);
    if (cached !== undefined) return cached;
    const measured = measureCtx.measureText(text).width;
    widthCache.set(text, measured);
    return measured;
  };

  const items: MosaicItem[] = [];

  // Shuffle bag gives varied but repeatable wording across the portrait.
  let bag: string[] = [];
  const nextToken = (): string => {
    if (bag.length === 0) {
      bag = [...mosaicTokens];
      for (let i = bag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return bag.pop() as string;
  };

  let y = rowHeight * 0.5;
  while (y < H - rowHeight * 0.2) {
    let x = -1.2 - rand() * 1.6;
    let placedOnRow = 0;
    while (true) {
      const text = nextToken();
      const width = measureWord(text);
      if (width > W * 0.34) continue; // avoid a rare single word crowding a row
      if (x >= W) break;

      const sampleY0 = clamp((y - fontSize * 0.52) / H, 0, 1);
      const sampleY1 = clamp((y + fontSize * 0.52) / H, 0, 1);
      const sampleX0 = clamp(x / W, 0, 1);
      const sampleX1 = clamp((x + width) / W, 0, 1);
      const [r, g, b] = sampleAverage(sampleX0, sampleY0, sampleX1, sampleY1);
      const { color, alpha } = styleColor(r, g, b);

      // Slight vertical sway keeps rows from looking mechanical.
      const jitterY = (rand() - 0.5) * 0.55;
      const itemY = y + jitterY;
      const pad = fontSize * 0.62;
      items.push({
        id: items.length,
        kind: 'word',
        x,
        y: itemY,
        bx: x - 1,
        by: itemY - pad,
        bw: width + 2,
        bh: pad * 2,
        alpha: alpha * weight,
        text,
        width,
        fontSize,
        fontWeight,
        fontFamily: 'Nunito, sans-serif',
        color,
        lines: [],
        cardWidth: 0,
        cardHeight: 0,
        background: '',
        rotate: 0,
        tapeColor: '',
        padX: 0,
        padY: 0,
        lineHeight: 1,
        startX: 0,
        startY: 0,
        delay: 0.04 + Math.pow(rand(), 0.86) * 2.62,
        duration: 1.04 + rand() * 0.42,
        startRotation: (rand() - 0.5) * 0.8,
        startScale: 1.25 + rand() * 0.75,
      });
      x += width + wordGap;
      placedOnRow += 1;
      // A little extra gap after every few words improves colour variation.
      if (placedOnRow % 4 === 0) x += 0.8;
    }
    y += rowHeight;
  }

  // Add the larger featured notes. They cover only calm parts of the photo:
  // the top corners and the lower clothing area, never the face.
  featuredPhrases.forEach((phrase, index) => {
    const font = fontForFeatured(phrase);
    const lines = wrapLines(measureCtx, phrase.text, font, phrase.maxWidth);
    measureCtx.font = font;
    const widest = Math.max(...lines.map((line) => measureCtx.measureText(line).width));
    const cardWidth = Math.min(phrase.maxWidth + phrase.padX * 2, Math.max(90, widest + phrase.padX * 2));
    const lineHeightPixels = phrase.fontSize * phrase.lineHeight;
    const cardHeight = lines.length * lineHeightPixels + phrase.padY * 2;
    const start = makeStartPosition(rand, W, H, 0);
    items.push({
      id: items.length,
      kind: 'featured',
      x: phrase.x,
      y: phrase.y,
      bx: phrase.x - cardWidth / 2 - 6,
      by: phrase.y - cardHeight / 2 - 8,
      bw: cardWidth + 12,
      bh: cardHeight + 16,
      alpha: 1,
      text: phrase.text,
      width: cardWidth,
      fontSize: phrase.fontSize,
      fontWeight: 700,
      fontFamily: font,
      color: phrase.color,
      lines,
      cardWidth,
      cardHeight,
      background: phrase.background,
      rotate: (phrase.rotate * Math.PI) / 180,
      tapeColor: phrase.tapeColor,
      padX: phrase.padX,
      padY: phrase.padY,
      lineHeight: lineHeightPixels,
      startX: start.startX,
      startY: start.startY,
      delay: 2.46 + index * 0.16,
      duration: 1.16,
      startRotation: (rand() > 0.5 ? 1 : -1) * (0.35 + rand() * 0.35),
      startScale: 0.72,
    });
  });

  // Start positions are assigned after all items exist so the array order
  // (which preserves dense words first) stays deterministic.
  for (const item of items) {
    if (item.startX !== 0 || item.startY !== 0) continue;
    const start = makeStartPosition(rand, W, H, item.id);
    item.startX = start.startX;
    item.startY = start.startY;
  }

  // Compensate for the light paper visible through gaps in the type.
  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = i; c < i + 3; c++) pixels[c] = (pixels[c] - 155) * 1.22 + 123;
  }
  analysisCtx.putImageData(sample, 0, 0);

  return {
    ink: analysis,
    width: W,
    height: H,
    items,
    wordCount: items.filter((item) => item.kind === 'word').length,
  };
}

/** Paints the paper base inside the logical 750-wide mosaic world. */
export function drawMosaicPaper(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#fffaf6');
  base.addColorStop(0.48, '#fff7f3');
  base.addColorStop(1, '#fff1f5');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // A very soft glow behind the centre keeps the portrait warm.
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.36, 20, width * 0.5, height * 0.36, width * 0.72);
  glow.addColorStop(0, 'rgba(255, 214, 232, 0.22)');
  glow.addColorStop(0.55, 'rgba(232, 200, 255, 0.08)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

/** Draws one settled word or one featured note in logical mosaic units. */
export function drawMosaicItem(
  ctx: CanvasRenderingContext2D,
  item: MosaicItem,
  alphaScale = 1,
  overrideX?: number,
  overrideY?: number,
  overrideRotation = 0,
  overrideScale = 1,
): void {
  const alpha = clamp(item.alpha * alphaScale, 0, 1);
  if (alpha <= 0.004) return;

  if (item.kind === 'word') {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${item.fontWeight} ${item.fontSize}px ${item.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = item.color;
    if (overrideScale !== 1 || overrideRotation !== 0) {
      ctx.translate(overrideX ?? item.x, overrideY ?? item.y);
      ctx.rotate(overrideRotation);
      ctx.scale(overrideScale, overrideScale);
      ctx.fillText(item.text, 0, 0);
    } else {
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 0.42;
      ctx.strokeText(item.text, overrideX ?? item.x, overrideY ?? item.y);
      ctx.fillText(item.text, overrideX ?? item.x, overrideY ?? item.y);
    }
    ctx.restore();
    return;
  }

  // Featured paper note.
  const cx = overrideX ?? item.x;
  const cy = overrideY ?? item.y;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(item.rotate + overrideRotation);
  ctx.scale(overrideScale, overrideScale);

  const w = item.cardWidth;
  const h = item.cardHeight;
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(116, 35, 67, 0.2)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 4;
  roundedRectPath(ctx, -w / 2, -h / 2, w, h, 9);
  ctx.fillStyle = item.background;
  ctx.fill();

  // Reset shadow before tape and text.
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Washi tape strip at the top.
  const tapeW = Math.min(82, Math.max(46, w * 0.26));
  ctx.save();
  ctx.translate(0, -h / 2 - 1);
  ctx.rotate(-0.055);
  roundedRectPath(ctx, -tapeW / 2, -5, tapeW, 12, 2);
  ctx.fillStyle = item.tapeColor;
  ctx.globalAlpha = alpha * 0.9;
  ctx.fill();
  ctx.restore();

  // A small heart doodle in the corner.
  ctx.save();
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = '#ff78b7';
  ctx.beginPath();
  const hx = w / 2 - 13;
  const hy = -h / 2 + 12;
  ctx.moveTo(hx, hy + 4.2);
  ctx.bezierCurveTo(hx - 7, hy - 0.5, hx - 4.5, hy - 6.5, hx, hy - 2.8);
  ctx.bezierCurveTo(hx + 4.5, hy - 6.5, hx + 7, hy - 0.5, hx, hy + 4.2);
  ctx.fill();
  ctx.restore();

  ctx.globalAlpha = alpha;
  ctx.fillStyle = item.color;
  ctx.font = `${item.fontWeight} ${item.fontSize}px ${item.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const totalTextHeight = item.lines.length * item.lineHeight;
  const firstLineY = -totalTextHeight / 2 + item.lineHeight / 2;
  item.lines.forEach((line, index) => {
    ctx.fillText(line, 0, firstLineY + index * item.lineHeight);
  });
  ctx.restore();
}

/** Small deterministic pseudo-random generator for scene decoration. */
export function makeSeededRandom(seed: number): () => number {
  return mulberry32(seed);
}
