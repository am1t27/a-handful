import { clamp, rng, type Pt } from './util.ts';

export type Mesh = { x: Float64Array; y: Float64Array; ea: Int32Array; eb: Int32Array; len: Float64Array; adj: Int32Array; start: Int32Array };

/** Jittered hexagonal lattice over a rectangle, six neighbours each. `pins` pull their nearest node onto themselves. */
export function hexMesh(x0: number, y0: number, w: number, h: number, step: number, seed: number, jitter: number, pins: Pt[] = []) {
  const r = rng(seed), dy = step * 0.866;
  const nx = Math.max(2, Math.round(w / step) + 1), ny = Math.max(2, Math.round(h / dy) + 1);
  const sx = w / (nx - 0.5), sy = h / (ny - 1), n = nx * ny;
  const x = new Float64Array(n), y = new Float64Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    x[k] = x0 + (i + (j & 1) * 0.5) * sx + (r() - 0.5) * jitter * step;
    y[k] = y0 + j * sy + (r() - 0.5) * jitter * step;
  }
  const pinned: number[] = [], used = new Set<number>();
  for (const p of pins) {
    const cj = Math.round((p[1] - y0) / sy);
    let best = -1, bd = 1e18;
    for (let j = Math.max(0, cj - 3); j <= Math.min(ny - 1, cj + 3); j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, d = (x[k] - p[0]) ** 2 + (y[k] - p[1]) ** 2;
      if (d < bd && !used.has(k)) { bd = d; best = k; }
    }
    if (best < 0) best = clamp(cj, 0, ny - 1) * nx;
    used.add(best); x[best] = p[0]; y[best] = p[1]; pinned.push(best);
  }
  const ea: number[] = [], eb: number[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i + 1 < nx) { ea.push(k); eb.push(k + 1); }
    if (j + 1 < ny) {
      const o = j & 1;
      ea.push(k); eb.push(k + nx);
      const d = o ? i + 1 : i - 1;
      if (d >= 0 && d < nx) { ea.push(k); eb.push(k + nx + (o ? 1 : -1)); }
    }
  }
  const m = ea.length, len = new Float64Array(m), deg = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) { len[e] = Math.hypot(x[ea[e]] - x[eb[e]], y[ea[e]] - y[eb[e]]); deg[ea[e] + 1]++; deg[eb[e] + 1]++; }
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i];
  const adj = new Int32Array(2 * m), at = deg.slice();
  for (let e = 0; e < m; e++) { adj[at[ea[e]]++] = e; adj[at[eb[e]]++] = e; }
  const mesh: Mesh = { x, y, ea: Int32Array.from(ea), eb: Int32Array.from(eb), len, adj, start: deg };
  return { mesh, pinned };
}
