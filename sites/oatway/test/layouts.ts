import { rng, type Pt, dist } from '../src/model/util.ts';
export function layout(k: number): { pts: Pt[]; w: number; h: number; kind: string } {
  const r = rng(k + 1), asp = [1.6, 1.78, 0.5, 0.75, 1.25][k % 5];
  const w = 1000 * Math.sqrt(asp), h = 1000 / Math.sqrt(asp), kind = ['random', 'random', 'cluster', 'line', 'random', 'few', 'many'][k % 7];
  const n = kind === 'few' ? 2 + (k % 3) : kind === 'many' ? 18 : 6 + Math.floor(r() * 9), pts: Pt[] = [];
  let sep = 92;
  while (pts.length < n) {
    const had = pts.length;
    for (let t = 0; t < 60; t++) {
      let p: Pt = [60 + r() * (w - 120), 60 + r() * (h - 120)];
      if (kind === 'cluster') { const c = pts.length % 2 ? 0.3 : 0.7; p = [w * c + (r() - 0.5) * w * 0.35, h * c + (r() - 0.5) * h * 0.35]; }
      if (kind === 'line') p = [60 + r() * (w - 120), h / 2 + (r() - 0.5) * 40];
      if (pts.every((q) => dist(p, q) > sep)) { pts.push(p); break; }
    }
    if (pts.length === had) sep *= 0.93;
    if (sep < 50) break;
  }
  return { pts, w, h, kind };
}
