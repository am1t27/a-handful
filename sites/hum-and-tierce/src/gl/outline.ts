// Dense closed outline for the bronze: the profile plus what a founder adds to it,
// raised moulding wires, a rounded lip, and normals that follow the curve.
import type { Profile } from '../profile.ts';

export const RINGS = 360;
export const OUTER_START = 116;
/** Heights (fraction of the side) and strengths of the moulding wires. */
export const WIRES: readonly (readonly [at: number, half: number, lift: number])[] = [
  [0.135, 0.0052, 1], [0.158, 0.0034, 0.6],
  [0.53, 0.004, 0.75], [0.552, 0.0062, 1.1], [0.574, 0.004, 0.75],
  [0.775, 0.0048, 0.9], [0.8, 0.0034, 0.6], [0.93, 0.0034, 0.6], [0.953, 0.0055, 1],
];
/** The inscription sits between these two heights. */
export const BAND: readonly [number, number] = [0.812, 0.92];

export interface Outline { r: Float32Array; y: Float32Array; nr: Float32Array; ny: Float32Array; inner: Float32Array }
export const makeOutline = (): Outline => ({ r: new Float32Array(RINGS), y: new Float32Array(RINGS), nr: new Float32Array(RINGS), ny: new Float32Array(RINGS), inner: new Float32Array(RINGS) });

const lerpLine = (line: Profile['outer'], from: number, u: number, o: [number, number]) => {
  const f = from + u * (line.length - 1 - from), i = Math.min(line.length - 2, Math.floor(f)), t = f - i;
  o[0] = line[i][0] + (line[i + 1][0] - line[i][0]) * t; o[1] = line[i][1] + (line[i + 1][1] - line[i][1]) * t;
};
const tmp: [number, number] = [0, 0];
const OUTER_CAP = 34;
/** Heights to sample on the outside: even, plus a tight cluster over each wire so it stays round. */
const SIDE_U = (() => {
  const n = RINGS - OUTER_START - OUTER_CAP, us: number[] = [];
  for (const [at, half] of WIRES) for (let k = -5; k <= 5; k++) us.push(at + half * Math.sin((k / 5) * Math.PI * 0.5));
  const even = n - us.length;
  for (let i = 0; i < even; i++) us.push(i / (even - 1));
  return us.sort((a, b) => a - b);
})();

export function fillOutline(p: Profile, o: Outline, wires = true) {
  let k = 0;
  const put = (r: number, y: number, inner: number) => { o.r[k] = Math.max(0, r); o.y[k] = y; o.inner[k] = inner; k++; };
  const LIP = 9, SIDE_IN = 80, CAP_IN = OUTER_START - LIP - SIDE_IN;
  const sideEnd = p.shoulderY, capStart = p.outer.findIndex((q) => q[1] >= sideEnd - 1e-9);
  // Inside, from the crown down.
  for (let i = 0; i < CAP_IN; i++) { lerpLine(p.inner, capStart, 1 - i / CAP_IN, tmp); put(tmp[0], tmp[1], 1); }
  const rl = (p.outerAt(0) - p.innerAt(0)) / 2, cx = p.outerAt(0) - rl;
  const y0 = rl * 0.55;
  for (let i = 0; i < SIDE_IN; i++) { const u = 1 - i / (SIDE_IN - 1), y = y0 + (sideEnd - y0) * (u * 0.55 + u * u * 0.45); put(p.innerAt(y), y, 1); }
  // Round the lip.
  for (let i = 0; i < LIP; i++) { const a = Math.PI * (1 - (i + 1) / (LIP + 1)); put(cx + Math.cos(a) * rl, y0 - Math.sin(a) * y0, 0); }
  // Outside, from the lip up, with wires.
  const CAP = OUTER_CAP, SIDE = SIDE_U.length, D = Math.min(p.radius * 2, sideEnd * 1.35);
  for (let i = 0; i < SIDE; i++) {
    const u = SIDE_U[i], y = y0 + (sideEnd - y0) * u;
    let r = p.outerAt(y);
    if (wires) for (const [at, half, lift] of WIRES) { const d = (u - at) / half; if (d > -1 && d < 1) r += Math.sqrt(1 - d * d) * lift * 0.0062 * D; }
    put(r, y, 0);
  }
  for (let i = 1; i <= CAP; i++) { const t = i / CAP; lerpLine(p.outer, capStart, Math.pow(t, 1.5), tmp); put(tmp[0], tmp[1], 0); }
  for (let i = 0; i < RINGS; i++) {
    const a = Math.max(0, i - 1), b = Math.min(RINGS - 1, i + 1);
    const dr = o.r[b] - o.r[a], dy = o.y[b] - o.y[a], l = Math.hypot(dr, dy) || 1;
    o.nr[i] = dy / l; o.ny[i] = -dr / l;
  }
  o.nr[0] = 0; o.ny[0] = -1; o.nr[RINGS - 1] = 0; o.ny[RINGS - 1] = 1;
}
