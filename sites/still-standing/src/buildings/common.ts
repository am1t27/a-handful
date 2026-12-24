import { arch, type Art, type P2, type Sheet } from '../fold.ts';

export type Ctx = CanvasRenderingContext2D;
export type Box = [number, number, number, number];

export const shift = (p: P2[], x: number, y: number): P2[] => p.map(([a, b]) => [a + x, b + y]);
export const flipX = (s: Sheet): Sheet => ({ outer: s.outer.map(([x, y]) => [-x, y]), holes: s.holes.map((q) => q.map(([x, y]) => [-x, y] as P2)), creases: s.creases?.map(([a, b, c]) => [-a, b, c]) });
export const art = (key: string, ppu: number, draw: Art['draw'], box?: Box): Art => ({ key, ppu, draw, box });

export function strokeRect(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string) { c.strokeStyle = color; c.lineWidth = w; c.strokeRect(x0, y0, x1 - x0, y1 - y0); }
export function hlines(c: Ctx, x0: number, x1: number, ys: number[], w: number, color: string) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const y of ys) { c.moveTo(x0, y); c.lineTo(x1, y); } c.stroke(); }
export function vlines(c: Ctx, y0: number, y1: number, xs: number[], w: number, color: string) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const x of xs) { c.moveTo(x, y0); c.lineTo(x, y1); } c.stroke(); }
export const steps = (a: number, b: number, d: number) => { const o: number[] = []; for (let x = a; x <= b + 1e-9; x += d) o.push(x); return o; };
export function fillPoly(c: Ctx, p: P2[], color: string) { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }
export function linePoly(c: Ctx, p: P2[], w: number, color: string) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); }

/** Half-round window split by n uprights: a list of holes. */
export function lunette(cx: number, y0: number, r: number, bar: number, uprights: number[], rail = 0): P2[][] {
  const out: P2[][] = [], xs = [-r, ...uprights, r];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i] + (i ? bar / 2 : 0), b = xs[i + 1] - (i < xs.length - 2 ? bar / 2 : 0);
    const top: P2[] = []; for (let k = 0; k <= 8; k++) { const x = b + (a - b) * (k / 8); top.push([cx + x, y0 + Math.sqrt(Math.max(0, r * r - x * x))]); }
    if (rail > 0) {
      const cut = top.map(([x, y]) => [x, Math.max(y, y0 + rail)] as P2);
      out.push([[cx + a, y0], [cx + b, y0], [cx + b, Math.min(y0 + rail - bar, top[0][1])], [cx + a, Math.min(y0 + rail - bar, top[8][1])]]);
      const tall = top.filter(([, y]) => y > y0 + rail + 0.002); if (tall.length > 1) out.push([[tall[tall.length - 1][0], y0 + rail], [tall[0][0], y0 + rail], ...tall]);
      void cut;
    } else out.push([[cx + a, y0], [cx + b, y0], ...top]);
  }
  return out.map((p) => p.filter((q, i) => { const n = p[(i + 1) % p.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > 1e-5; })).filter((p) => p.length > 2);
}
/** Row of arched openings. */
export const arcade = (x0: number, pitch: number, n: number, y0: number, spring: number, r: number, seg = 8) => Array.from({ length: n }, (_, i) => arch(x0 + pitch * (i + 0.5), y0, spring, r, seg));
