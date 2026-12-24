// Science Gothic as raw outlines. Nine static masters (3 weights x 3 widths) share one point
// structure, so any weight and width in between is a blend of points, and every point can then
// be pushed about by the wind.

export interface Poly { xy: Float32Array; /** how far each vertex faces downwind, -1 to 1 */ nx: Float32Array; ends: Uint16Array; adv: number }

interface Meta {
  chars: string; topo: [number[], string][]; adv: number[][]; points: number;
  avar: [number, number][]; kern: Record<string, number[]>;
}

const UPM = 2000;
export const CAP = 0.7;
export const XH = 0.5;

let meta: Meta;
let pts: Int16Array;
const index = new Map<string, number>();
const start: number[] = [];
const cache = new Map<number, Poly>();
const w9 = new Float64Array(9);

export async function loadFace(base: string) {
  const [m, b] = await Promise.all([
    fetch(base + 'fonts/masters.json').then((r) => r.json() as Promise<Meta>),
    fetch(base + 'fonts/masters.bin').then((r) => r.arrayBuffer()),
  ]);
  meta = m;
  pts = new Int16Array(b);
  let n = 0;
  [...m.chars].forEach((c, i) => {
    index.set(c, i);
    start.push(n);
    const e = m.topo[i][0];
    n += e.length ? e[e.length - 1] + 1 : 0;
  });
}

/** Bilinear weights of the nine masters for a weight and width, through the font's own avar map. */
function blend(wg: number, wd: number) {
  let n = wg < 400 ? (wg - 400) / 300 : (wg - 400) / 500;
  const thin = Math.min(0, n + 1); // below 100 the masters are carried on past the font's own limit
  n = Math.max(-1, Math.min(1, n));
  const a = meta.avar;
  for (let i = 1; i < a.length; i++) if (n <= a[i][0]) {
    n = a[i - 1][1] + ((n - a[i - 1][0]) / (a[i][0] - a[i - 1][0])) * (a[i][1] - a[i - 1][1]);
    break;
  }
  const d = Math.max(-1, Math.min(1, wd < 100 ? (wd - 100) / 50 : (wd - 100) / 100));
  n += thin;
  const g0 = Math.max(0, -n), g2 = Math.max(0, n), g1 = 1 - g0 - g2;
  const d0 = Math.max(0, -d), d2 = Math.max(0, d), d1 = 1 - d0 - d2;
  w9[0] = g0 * d0; w9[1] = g1 * d0; w9[2] = g2 * d0;
  w9[3] = g0 * d1; w9[4] = g1 * d1; w9[5] = g2 * d1;
  w9[6] = g0 * d2; w9[7] = g1 * d2; w9[8] = g2 * d2;
}
const mix9 = (a: number[]) => { let s = 0; for (let i = 0; i < 9; i++) s += w9[i] * a[i]; return s; };

/** Outline of one letter in em units, y down, baseline at 0. `fine` = longest edge in em. */
export function glyph(ch: string, wg: number, wd: number, fine = 0.04): Poly {
  const gi = index.get(ch) ?? index.get(' ')!;
  const qg = Math.round(Math.max(20, Math.min(900, wg)) / 5), qd = Math.round(Math.max(50, Math.min(200, wd)));
  const qf = Math.round(fine * 200);
  const key = ((gi * 200 + qg) * 256 + qd) * 256 + qf;
  const hit = cache.get(key);
  if (hit) return hit;
  if (cache.size > 6000) cache.clear();
  blend(qg * 5, qd);
  const [ends, on] = meta.topo[gi];
  const P = meta.points, s0 = start[gi];
  const px = (i: number) => { let v = 0; for (let m = 0; m < 9; m++) if (w9[m]) v += w9[m] * pts[(m * P + s0 + i) * 2]; return v / UPM; };
  const py = (i: number) => { let v = 0; for (let m = 0; m < 9; m++) if (w9[m]) v += w9[m] * pts[(m * P + s0 + i) * 2 + 1]; return -v / UPM; };
  const out: number[] = [], oe: number[] = [];
  let a = 0;
  for (const e of ends) {
    const n = e - a + 1;
    const X: number[] = [], Y: number[] = [], O: boolean[] = [];
    // make every implied on-curve point explicit
    for (let i = 0; i < n; i++) {
      const j = a + i, k = a + ((i + 1) % n), jo = on[j] === '1', ko = on[k] === '1';
      X.push(px(j)); Y.push(py(j)); O.push(jo);
      if (!jo && !ko) { X.push((px(j) + px(k)) / 2); Y.push((py(j) + py(k)) / 2); O.push(true); }
    }
    let f = O.indexOf(true); if (f < 0) f = 0;
    const N = X.length;
    let cx = X[f], cy = Y[f];
    for (let i = 1; i <= N; i++) {
      const j = (f + i) % N;
      if (O[j]) {
        const len = Math.hypot(X[j] - cx, Y[j] - cy), k = Math.max(1, Math.ceil(len / fine));
        for (let q = 1; q <= k; q++) out.push(cx + ((X[j] - cx) * q) / k, cy + ((Y[j] - cy) * q) / k);
        cx = X[j]; cy = Y[j];
      } else {
        const z = (j + 1) % N, len = Math.hypot(X[j] - cx, Y[j] - cy) + Math.hypot(X[z] - X[j], Y[z] - Y[j]);
        const k = Math.max(fine > 0.2 ? 2 : 3, Math.ceil(len / (fine < 0.1 ? fine * 0.4 : fine)));
        for (let q = 1; q <= k; q++) {
          const t = q / k, u = 1 - t;
          out.push(u * u * cx + 2 * u * t * X[j] + t * t * X[z], u * u * cy + 2 * u * t * Y[j] + t * t * Y[z]);
        }
        cx = X[z]; cy = Y[z]; i++;
      }
    }
    oe.push(out.length / 2);
    a = e + 1;
  }
  const nx = new Float32Array(out.length / 2);
  for (let e = 0, i0 = 0; e < oe.length; i0 = oe[e++]) {
    const m = oe[e] - i0;
    for (let i = 0; i < m; i++) {
      const b = i0 + ((i + m - 1) % m), d = i0 + ((i + 1) % m);
      const tx = out[d * 2] - out[b * 2], ty = out[d * 2 + 1] - out[b * 2 + 1];
      nx[i0 + i] = ty / (Math.hypot(tx, ty) || 1);
    }
  }
  const p = { xy: new Float32Array(out), nx, ends: new Uint16Array(oe), adv: mix9(meta.adv[gi]) / UPM };
  cache.set(key, p);
  return p;
}

export interface Line { ch: string[]; x: number[]; w: number[]; width: number }
const lines = new Map<string, Line>();

/** Set a line of text: pen positions in em, kerned, with optional tracking. */
export function setLine(text: string, wg: number, wd: number, track = 0): Line {
  const key = text + '|' + Math.round(wg / 5) + '|' + Math.round(wd) + '|' + track;
  const hit = lines.get(key);
  if (hit) return hit;
  if (lines.size > 3000) lines.clear();
  const l: Line = { ch: [...text], x: [], w: [], width: 0 };
  let x = 0;
  for (let i = 0; i < l.ch.length; i++) {
    const a = glyph(l.ch[i], wg, wd, 0.3).adv;
    l.x.push(x); l.w.push(a);
    let k = 0;
    const kp = meta.kern[l.ch[i] + (l.ch[i + 1] ?? '')];
    if (kp) { blend(Math.round(wg / 5) * 5, Math.round(wd)); k = mix9(kp) / UPM; }
    x += a + k + (i < l.ch.length - 1 ? track : 0);
  }
  l.width = x;
  lines.set(key, l);
  return l;
}

/** The width-axis value that makes a line exactly fill `target` em. Returns [wdth, leftover scale]. */
export function fitWidth(text: string, wg: number, target: number, track = 0): [number, number] {
  let lo = 50, hi = 200;
  if (setLine(text, wg, lo, track).width >= target) return [lo, target / setLine(text, wg, lo, track).width];
  if (setLine(text, wg, hi, track).width <= target) return [hi, target / setLine(text, wg, hi, track).width];
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (setLine(text, wg, m, track).width < target) lo = m; else hi = m; }
  const w = Math.round((lo + hi) / 2);
  return [w, target / setLine(text, wg, w, track).width];
}

/** Where a warp writes its answer; n is how far the vertex faces downwind. Module level so that frame loops allocate nothing. */
export const q = { x: 0, y: 0, n: 0 };
export type Warp = (x: number, y: number) => void;

type C = CanvasRenderingContext2D;

/** Add a letter to the current path, every vertex pushed through `warp` (page pixels in and out). */
export function put(c: C, p: Poly, x: number, y: number, size: number, warp: Warp, sx = 1) {
  const { xy, nx, ends } = p;
  let i = 0;
  for (let e = 0; e < ends.length; e++) {
    const end = ends[e] * 2;
    q.n = nx[i >> 1];
    warp(x + xy[i] * size * sx, y + xy[i + 1] * size);
    c.moveTo(q.x, q.y);
    for (i += 2; i < end; i += 2) { q.n = nx[i >> 1]; warp(x + xy[i] * size * sx, y + xy[i + 1] * size); c.lineTo(q.x, q.y); }
    c.closePath();
  }
}

/** Add a letter rigidly: turned about its own point (ox, oy in em) and placed at x, y. */
export function stamp(c: C, p: Poly, x: number, y: number, size: number, rot: number, ox = 0, oy = 0, sx = 1) {
  const { xy, ends } = p;
  const co = Math.cos(rot) * size, si = Math.sin(rot) * size;
  let i = 0;
  for (let e = 0; e < ends.length; e++) {
    const end = ends[e] * 2;
    let u = (xy[i] - ox) * sx, v = xy[i + 1] - oy;
    c.moveTo(x + u * co - v * si, y + u * si + v * co);
    for (i += 2; i < end; i += 2) { u = (xy[i] - ox) * sx; v = xy[i + 1] - oy; c.lineTo(x + u * co - v * si, y + u * si + v * co); }
    c.closePath();
  }
}

const bare = new WeakMap<Poly, Poly>();
/** The same letter without its dot: the contour that floats above the x-height goes. */
export function dotless(p: Poly): Poly {
  const hit = bare.get(p);
  if (hit) return hit;
  const xy: number[] = [], nx: number[] = [], ends: number[] = [];
  let i = 0;
  for (const e of p.ends) {
    let low = -9;
    for (let j = i; j < e; j++) low = Math.max(low, p.xy[j * 2 + 1]);
    if (low > -XH) { for (let j = i; j < e; j++) { xy.push(p.xy[j * 2], p.xy[j * 2 + 1]); nx.push(p.nx[j]); } ends.push(xy.length / 2); }
    i = e;
  }
  const r = { xy: new Float32Array(xy), nx: new Float32Array(nx), ends: new Uint16Array(ends), adv: p.adv };
  bare.set(p, r);
  return r;
}

const blocks = new Map<string, Path2D>();
/** A line of small, unbent text as one reusable path. */
export function textPath(text: string, wg: number, wd: number): Path2D {
  const key = text + Math.round(wg / 5) + '/' + Math.round(wd);
  let p = blocks.get(key);
  if (!p) {
    if (blocks.size > 400) blocks.clear();
    p = new Path2D();
    const l = setLine(text, wg, wd);
    for (let i = 0; i < l.ch.length; i++) stamp(p as unknown as C, glyph(l.ch[i], wg, wd, 0.25), l.x[i], 0, 1, 0);
    blocks.set(key, p);
  }
  return p;
}
