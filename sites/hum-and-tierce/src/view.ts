// One projection shared by the SVG drawing and the WebGL camera, so the two halves meet on the axis.
// It is a view camera with a shifted lens: level, long, and slightly below the mouth.
import { bell, clamp, mix } from './store.ts';
import { IDEAL } from './profile.ts';

export const view = {
  w: 1, h: 1, mobile: false, low: false,
  /** Where the words end on a phone, in px: the hero's, and the loam chapter's. */
  copy: 300, copy2: 300,
  /** The cut's top and bottom, in px. */
  top: 0, foot: 1,
  /** Screen position of the bell axis and of the lip, in px. */
  axis: 0, lip: 0,
  /** px per metre. */
  scale: 1,
  /** 0: the whole canvas is live. 1: only right of `cut`. */
  cut: 0,
  /** Eye height above the lip and distance from the axis, metres. */
  eye: -0.4, dist: 8,
};

export interface Framing { axis: number; lip: number; r: number; h: number }
/** Scale that fits a radius of `r * w` and a height of `h * vh`. */
export function fitScale(f: Framing) {
  const p = bell.profile;
  return Math.min((f.r * view.w) / p.radius, (f.h * view.h) / p.height);
}
/** Scale at which a bigger bell looks bigger. One fixed scale, the one that suits the true bell, held until a bell
 *  would leave the frame or get too small to work on. `fitScale` alone would hide every change of size. */
export function trueScale(f: Framing) {
  const p = bell.profile, w = f.r * view.w, h = f.h * view.h, one = Math.min(w / (IDEAL.lip / 2), h / (IDEAL.lip * IDEAL.height));
  const most = Math.min((w * (view.mobile ? 1.04 : 1.13)) / p.radius, (h * 1.1) / p.height), small = (w * (view.mobile ? 0.55 : 0.6)) / p.radius;
  // A small bell may look small. Only a flat one is drawn larger, so that its handles are not on top of each other.
  const least = Math.max(small, Math.min((w * 0.92) / p.radius, (view.mobile ? 165 : 120) / p.height));
  return Math.min(most, Math.max(least, one));
}
export const sx = (x: number) => view.axis + x * view.scale;
export const sy = (y: number) => view.lip - y * view.scale;

export function mixFraming(a: Framing, b: Framing, t: number): Framing {
  return { axis: mix(a.axis, b.axis, t), lip: mix(a.lip, b.lip, t), r: mix(a.r, b.r, t), h: mix(a.h, b.h, t) };
}
export function measure() {
  view.w = document.documentElement.clientWidth; view.h = window.innerHeight;
  view.mobile = view.w <= 900 && view.h > 480; // a phone on its side gets the wide layout, in a plainer form
  view.low = view.h <= 480;
}
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };

export interface Box { l: number; t: number; r: number; b: number }
/** Headstock size follows the shoulder, not the lip. */
export const stockSize = () => bell.profile.radius * Math.min(1.25, Math.max(0.72, bell.params.shoulder / 0.5));
const along = (line: readonly (readonly [number, number])[], y: number) => {
  if (y < 0 || y > line[line.length - 1][1]) return 0;
  let a = 0, b = line.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (line[m][1] > y) b = m; else a = m; }
  const [r0, y0] = line[a], [r1, y1] = line[b]; return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
};
export const outerRadius = (y: number) => along(bell.profile.outer, y);
export const innerRadius = (y: number) => along(bell.profile.inner, y);
/** Largest scale, not above `s`, at which the bell (and its headstock) stays clear of every box of words. */
export function keepClear(s: number, axis: number, lipAt: (s: number) => number, boxes: Box[], stock: boolean, gap = 24, split = false): number {
  const H = bell.profile.height, ss = stockSize();
  const clear = (k: number) => {
    const lip = lipAt(k);
    for (const b of boxes) for (let y = b.t - 6; ; y = Math.min(b.b + 6, y + 9)) {
      const m = (lip - y) / k; let r = outerRadius(m) * 1.012;
      if (stock && m > H && m < H + 0.56 * ss && (!split || b.r > axis)) r = 1.36 * ss; // behind a drawing there is no timber to the left
      if (r > 0 && axis - r * k < b.r + gap && axis + r * k > b.l - gap) return false;
      if (y >= b.b + 6) break;
    }
    return true;
  };
  const floor = s * 0.3; while (s > floor && !clear(s)) s *= 0.975;
  return s;
}

/** Where the ink of some words is, not the block they are set in: one box per line of text, or the control itself. */
export function inkOf(q: string): DOMRect[] {
  const out: DOMRect[] = [], pen = document.createRange();
  for (const e of document.querySelectorAll<HTMLElement>(q)) {
    const leaves = e.matches('h1,h2,p,a,button,input') ? [e] : [...e.querySelectorAll<HTMLElement>('h2,p,button,input,a,.years-now')];
    for (const l of leaves) { if (l.matches('button,input')) { const r = l.getBoundingClientRect(); if (r.width) out.push(r); continue; } pen.selectNodeContents(l); for (const r of pen.getClientRects()) if (r.width > 1) out.push(r); }
  }
  return out;
}
