import { DEFAULT_FADED_PALETTE, type PosterCopy } from "./posterTypes";

export const POSTER_WIDTH = 720;
export const POSTER_HEIGHT = 1080;

const W = POSTER_WIDTH;
const H = POSTER_HEIGHT;
const INK = "#120c24";
const CREAM = "#efe6d2";
const HEX = /^#[0-9a-fA-F]{6}$/;
const TOKEN =
  /[\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]|[^\s\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]+|\s+/g;

const CJK_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", "Microsoft YaHei", sans-serif';
const DISPLAY_FONT = `"Bricolage Grotesque", ${CJK_STACK}`;
const BODY_FONT = `"Space Grotesk", ${CJK_STACK}`;

/** Hard-stop chrome bands (top to bottom) matching the design's --gradient-chrome. */
const CHROME_BANDS: ReadonlyArray<[number, string]> = [
  [0, "#2e3766"],
  [0.18, "#8fadc4"],
  [0.36, "#e6f2f8"],
  [0.52, "#e09a55"],
  [0.56, "#6b4a35"],
  [0.74, "#b08f6e"],
];

type Ctx = CanvasRenderingContext2D;

/** Font specs the poster uses; load them before drawing so canvas text is not in a fallback face. */
export const POSTER_FONT_SPECS = [
  `800 64px ${DISPLAY_FONT}`,
  `700 32px ${BODY_FONT}`,
];

function hexToRgb(hex: string): [number, number, number] {
  const value = HEX.test(hex) ? Number.parseInt(hex.slice(1), 16) : 0xd9578f;
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const lerp = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${lerp(ar, br)},${lerp(ag, bg)},${lerp(ab, bb)})`;
}

function inks(colors: string[]): string[] {
  const valid = colors.filter((c) => HEX.test(c));
  for (const fallback of DEFAULT_FADED_PALETTE) {
    if (valid.length >= 3) break;
    if (!valid.includes(fallback)) valid.push(fallback);
  }
  return valid;
}

function seededRandom(seed: number): () => number {
  let state = (Math.abs(Math.trunc(seed)) * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapLines(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  const push = () => {
    if (line.trim()) lines.push(line.trim());
    line = "";
  };
  for (const token of text.match(TOKEN) ?? []) {
    if (/^\s+$/.test(token)) {
      if (line) line += " ";
      continue;
    }
    if (ctx.measureText(line + token).width <= maxWidth) {
      line += token;
      continue;
    }
    push();
    if (ctx.measureText(token).width <= maxWidth) {
      line = token;
      continue;
    }
    for (const ch of Array.from(token)) {
      if (line && ctx.measureText(line + ch).width > maxWidth) push();
      line += ch;
    }
  }
  push();
  return lines;
}

interface Fit {
  font: (size: number) => string;
  maxWidth: number;
  maxHeight: number;
  maxSize: number;
  minSize: number;
  maxLines: number;
  lineHeight: number;
}

function fitText(ctx: Ctx, text: string, o: Fit) {
  let size = o.maxSize;
  for (;;) {
    ctx.font = o.font(size);
    const lines = wrapLines(ctx, text, o.maxWidth);
    const fits =
      lines.length <= o.maxLines &&
      lines.length * size * o.lineHeight <= o.maxHeight;
    if (fits || size <= o.minSize)
      return { lines: lines.slice(0, o.maxLines), size };
    size -= 2;
  }
}

function lineYs(count: number, size: number, lh: number, centerY: number) {
  const total = count * size * lh;
  return Array.from(
    { length: count },
    (_, i) => centerY - total / 2 + (i + 0.5) * size * lh,
  );
}

/** Chunky chrome film-title: hard extrusion, misregistered ink ghosts, banded metal fill. */
function drawChromeTitle(ctx: Ctx, text: string, centerY: number) {
  const fit = fitText(ctx, text.toUpperCase(), {
    font: (s) => `800 ${s}px ${DISPLAY_FONT}`,
    maxWidth: 640,
    maxHeight: 330,
    maxSize: 128,
    minSize: 36,
    maxLines: 3,
    lineHeight: 1.02,
  });
  const { size } = fit;
  ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "miter";
  const depth = Math.max(4, Math.round(size / 14));
  const ys = lineYs(fit.lines.length, size, 1.02, centerY);
  fit.lines.forEach((line, i) => {
    const y = ys[i] ?? centerY;
    const x = W / 2;
    ctx.fillStyle = INK;
    for (let d = depth; d > 0; d--) ctx.fillText(line, x + d, y + d);
    ctx.lineWidth = Math.max(4, size / 12);
    ctx.strokeStyle = INK;
    ctx.strokeText(line, x, y);
    ctx.fillStyle = "rgba(217,87,143,0.9)";
    ctx.fillText(line, x - 3, y + 1);
    ctx.fillStyle = "rgba(111,196,212,0.8)";
    ctx.fillText(line, x + 3, y - 1);
    const top = y - size * 0.42;
    const fill = ctx.createLinearGradient(0, top, 0, top + size * 0.84);
    CHROME_BANDS.forEach(([stop, color], k) => {
      const next = CHROME_BANDS[k + 1]?.[0] ?? 1;
      fill.addColorStop(stop, color);
      fill.addColorStop(Math.max(stop, next - 0.001), color);
    });
    ctx.fillStyle = fill;
    ctx.fillText(line, x, y);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(230,242,248,0.75)";
    ctx.strokeText(line, x, y);
  });
  return (ys[ys.length - 1] ?? centerY) + size * 0.55;
}

function drawPlainLines(
  ctx: Ctx,
  text: string,
  centerY: number,
  color: string,
  maxSize: number,
) {
  const fit = fitText(ctx, text.toUpperCase(), {
    font: (s) => `700 ${s}px ${BODY_FONT}`,
    maxWidth: 600,
    maxHeight: 84,
    maxSize,
    minSize: 16,
    maxLines: 2,
    lineHeight: 1.2,
  });
  ctx.font = `700 ${fit.size}px ${BODY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lineYs(fit.lines.length, fit.size, 1.2, centerY).forEach((y, i) => {
    const line = fit.lines[i] ?? "";
    ctx.fillStyle = INK;
    ctx.fillText(line, W / 2 + 3, y + 3);
    ctx.fillStyle = color;
    ctx.fillText(line, W / 2, y);
  });
}

/** Rough analog finish: misregistration, colour bleed, posterize, fade, grain, scanlines. */
function roughFinish(ctx: Ctx, seed: number, overlay: boolean) {
  const img = ctx.getImageData(0, 0, W, H);
  const src = img.data;
  const out = new Uint8ClampedArray(src.length);
  const rand = seededRandom(seed);
  const at = (x: number, y: number, c: number) =>
    src[(y * W + Math.min(W - 1, Math.max(0, x))) * 4 + c] ?? 0;
  for (let y = 0; y < H; y++) {
    const scanRow = y % 3 === 2;
    const scan = scanRow ? 0.8 : 1;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let r = (at(x - 4, y, 0) + at(x - 3, y, 0) + at(x - 2, y, 0)) / 3;
      const g = (at(x, y, 1) + at(x + 1, y, 1)) / 2;
      let b = (at(x + 2, y, 2) + at(x + 3, y, 2) + at(x + 4, y, 2)) / 3;
      let gg = g;
      const lum = 0.3 * r + 0.59 * gg + 0.11 * b;
      r = lum + (r - lum) * 0.82;
      gg = lum + (gg - lum) * 0.82;
      b = lum + (b - lum) * 0.82;
      const n = (rand() - 0.5) * 34;
      const q = (v: number) => Math.round((v + n) / 36) * 36;
      out[i] = (20 + q(r) * 0.86) * scan;
      out[i + 1] = (14 + q(gg) * 0.84) * scan;
      out[i + 2] = (30 + q(b) * 0.8) * scan;
      // Overlay mode keeps transparency so the DOM picture beneath still shows,
      // adding scanline rows and sparse grain on top of it.
      out[i + 3] = overlay
        ? Math.max(src[i + 3] ?? 0, scanRow ? 60 : 0, Math.abs(n) > 15 ? 40 : 0)
        : 255;
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function sizeOf(image: ImageBitmap | HTMLImageElement): [number, number] {
  return image instanceof HTMLImageElement
    ? [image.naturalWidth, image.naturalHeight]
    : [image.width, image.height];
}

/**
 * Composite the AI image, overlay the film-title copy, then apply the rough retro finish.
 * With a null image the canvas becomes a transparent overlay for a picture layered beneath it.
 */
export function renderPoster(
  canvas: HTMLCanvasElement,
  image: ImageBitmap | HTMLImageElement | null,
  copy: PosterCopy,
  seed: number,
) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const pal = inks(copy.palette);

  ctx.clearRect(0, 0, W, H);
  if (image) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, H);
    const low = document.createElement("canvas");
    low.width = W / 2;
    low.height = H / 2;
    const lc = low.getContext("2d");
    const [iw, ih] = sizeOf(image);
    if (lc && iw > 0 && ih > 0) {
      const scale = Math.max(low.width / iw, low.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      lc.drawImage(image, (low.width - dw) / 2, (low.height - dh) / 2, dw, dh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(low, 0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
    }
  }

  for (let k = 0; k < 5; k++) {
    ctx.fillStyle = `rgba(18,12,36,${0.5 - k * 0.1})`;
    ctx.fillRect(0, 0, W, 140 + k * 70);
  }

  const titleBottom = drawChromeTitle(ctx, copy.headline, 230);
  const laserY = Math.min(560, titleBottom + 14);
  ctx.fillStyle = pal[0] ?? "#d9578f";
  ctx.fillRect(36, laserY, W - 72, 3);
  ctx.fillStyle = pal[1] ?? "#6fc4d4";
  ctx.fillRect(36, laserY + 4, W - 72, 1);
  if (copy.subtitle.trim()) {
    drawPlainLines(
      ctx,
      copy.subtitle,
      laserY + 52,
      mix(pal[2] ?? "#e3b45a", CREAM, 0.35),
      32,
    );
  }

  if (copy.tagline.trim()) {
    ctx.fillStyle = "rgba(18,12,36,0.82)";
    ctx.fillRect(28, 948, W - 56, 96);
    ctx.fillStyle = pal[0] ?? "#d9578f";
    ctx.fillRect(28, 948, W - 56, 3);
    ctx.fillStyle = pal[1] ?? "#6fc4d4";
    ctx.fillRect(28, 1041, W - 56, 3);
    drawPlainLines(
      ctx,
      copy.tagline,
      996,
      mix(pal[1] ?? "#6fc4d4", CREAM, 0.4),
      30,
    );
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = mix(pal[1] ?? "#6fc4d4", INK, 0.3);
  ctx.strokeRect(16, 16, W - 32, H - 32);

  try {
    roughFinish(ctx, seed, !image);
  } catch {
    // A tainted canvas cannot be read back; keep the composited title without the finish.
  }
}
