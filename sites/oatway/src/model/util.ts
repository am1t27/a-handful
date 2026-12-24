export type Pt = [number, number];
export type Lamp = { x: number; y: number; r: number };

export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value noise in 0..1, deterministic for a seed. */
export function noise2(seed: number) {
  const h = (x: number, y: number) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed | 0, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** How brightly a point is lit, 0 (dark) to 1. */
export function lightAt(lamps: Lamp[], x: number, y: number) {
  let v = 0;
  for (const l of lamps) {
    const d = Math.hypot(x - l.x, y - l.y) / l.r;
    if (d < 1.15) v = Math.max(v, clamp((1.15 - d) / 0.4, 0, 1));
  }
  return v;
}

export function polyLength(p: Pt[]) {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]);
  return s;
}

/** Even resampling to n points, ends kept. */
export function resample(p: Pt[], n: number): Pt[] {
  const L = polyLength(p);
  const out: Pt[] = [[p[0][0], p[0][1]]];
  let i = 1, acc = 0;
  for (let k = 1; k < n - 1; k++) {
    const t = (L * k) / (n - 1);
    while (i < p.length - 1 && acc + dist(p[i - 1], p[i]) < t) { acc += dist(p[i - 1], p[i]); i++; }
    const d = dist(p[i - 1], p[i]) || 1, f = clamp((t - acc) / d, 0, 1);
    out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]);
  }
  const e = p[p.length - 1];
  out.push([e[0], e[1]]);
  return out;
}

/** Binary min-heap of ids. */
export class Heap {
  private h: number[] = [];
  private k: number[] = [];
  get size() { return this.h.length; }
  push(id: number, key: number) {
    this.h.push(id); this.k.push(key);
    let i = this.h.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.k[p] <= this.k[i]) break; this.swap(i, p); i = p; }
  }
  private swap(a: number, b: number) {
    const h = this.h, k = this.k, t = h[a], u = k[a];
    h[a] = h[b]; h[b] = t; k[a] = k[b]; k[b] = u;
  }
  pop(): [number, number] {
    const h = this.h, k = this.k, id = h[0], key = k[0], lh = h.pop()!, lk = k.pop()!;
    if (h.length) {
      h[0] = lh; k[0] = lk;
      for (let i = 0; ;) {
        let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < h.length && k[l] < k[m]) m = l;
        if (r < h.length && k[r] < k[m]) m = r;
        if (m === i) break;
        this.swap(i, m); i = m;
      }
    }
    return [id, key];
  }
}
