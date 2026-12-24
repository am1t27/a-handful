import { loadFace } from './type';
export { loadFace };

export interface Box { x: number; y: number; w: number; h: number }

export interface Scene {
  c: CanvasRenderingContext2D;
  W: number; H: number;
  /** portrait page */
  tall: boolean;
  /** continuous force, and how far it is from this plate's own number */
  F: number; k: number;
  /** seconds */
  t: number;
  ink: string; field: string;
  /** where the words of the caption sit, kept clear by the drawing */
  cap: Box;
  /** the open part of the page above or below the caption */
  a0: number; a1: number;
  /** height of the bar of controls along the top, on upright pages */
  bar: number;
  /** extra wind from the visitor's breath, arriving from the left */
  gust: (x: number, y: number) => number;
  /** radius of the opening eye, 0 until the hurricane breaks */
  eye: number;
  /** the drawing has its part of a short wide page to itself, beside the caption */
  solo: boolean;
  /** from the right edge of the page to the mast of the wind barbs */
  edge: number;
  /** width kept clear of words at the right, where the barbs are; only artwork may run through it */
  rail: number;
  /** coarser letters on small or slow screens */
  lite: boolean;
}
export type Plate = (s: Scene) => void;

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A repeatable random number for an integer. */
export const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const h1 = (n: number) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 2147483648 - 1; };
/** Smooth one-dimensional noise, -1 to 1. */
export const noise = (x: number, seed = 0) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), s = Math.round(seed * 5701);
  return h1(i + s) * (1 - u) + h1(i + 1 + s) * u;
};

/** The one curve of the whole book: thin and narrow in a calm, black and wide in a hurricane. */
export const wgOf = (F: number) => 100 + 800 * clamp(F / 12);
export const wdOf = (F: number) => 50 + 150 * clamp(F / 12);

/** Streaks blown off the lee side of a stroke. `n` is the vertex normal, `len` the longest streak. */
export const streak = (y: number, n: number, pitch: number, len: number, seed: number, t: number) => {
  if (n <= 0.15) return 0;
  const v = Math.max(0, noise(y / pitch, seed)), w = 0.55 + 0.45 * noise(y / (pitch * 9) - t * 1.7, seed + 7);
  return n * v * v * w * len;
};

/** Ink with a sliver of bare paper round it, so that overlapping shapes stay apart. */
export const inked = (s: Scene, w: number) => {
  const c = s.c;
  c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = s.field; c.stroke(); c.fill();
};

/** Is this point outside the caption, with some room to spare? */
export const free = (s: Scene, x: number, y: number, pad: number) => x < s.cap.x - pad || x > s.cap.x + s.cap.w + pad || y < s.cap.y - pad || y > s.cap.y + s.cap.h + pad;

/** Work out the open part of the page from where the caption sits. */
export const openArea = (s: Scene) => {
  const { cap, H } = s, mid = cap.y + cap.h / 2;
  s.a0 = cap.h && mid < H * 0.5 ? cap.y + cap.h + H * 0.02 : 0;
  s.a1 = cap.h && mid >= H * 0.5 ? cap.y - H * 0.02 : H;
};
