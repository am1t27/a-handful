// How the mould searches. A shortest-path tree spreads from the depot over a fine jittered lattice with
// uneven going, so the front advances in lobes and every vein is as wide as the area it feeds.
import { hexMesh } from './mesh.ts';
import { clamp, dist, Heap, lightAt, noise2, rng, type Lamp, type Pt } from './util.ts';

export const STRIDE = 20;
/** Vein kinds understood by the renderer. */
export const FLOOD = 0, FAN = 1, HALO = 2, TUBE = 3, TRACE = 4;
export type Fan = { x: number; y: number; ang: number; reach: number; spread: number; step?: number; seed?: number };

type Tree = { x: Float64Array; y: Float64Array; up: Int32Array; t: Float64Array; acc: Float64Array; order: number[] };

function spread(mesh: ReturnType<typeof hexMesh>['mesh'], src: number, seed: number, limit: number, going: (x: number, y: number) => number): Tree {
  const n = mesh.x.length, t = new Float64Array(n).fill(Infinity), up = new Int32Array(n).fill(-1), acc = new Float64Array(n).fill(1), r = rng(seed + 5);
  const w = new Float64Array(mesh.len.length);
  for (let e = 0; e < w.length; e++) { const a = mesh.ea[e], b = mesh.eb[e]; w[e] = mesh.len[e] * (0.55 + 0.9 * r()) * going((mesh.x[a] + mesh.x[b]) / 2, (mesh.y[a] + mesh.y[b]) / 2); }
  const heap = new Heap(), order: number[] = [], done = new Uint8Array(n);
  t[src] = 0; heap.push(src, 0);
  while (heap.size) {
    const [i, k] = heap.pop(); if (done[i]) continue;
    if (k > limit) break;
    done[i] = 1; order.push(i);
    for (let q = mesh.start[i]; q < mesh.start[i + 1]; q++) {
      const e = mesh.adj[q], o = mesh.ea[e] === i ? mesh.eb[e] : mesh.ea[e], d = k + w[e];
      if (d < t[o]) { t[o] = d; up[o] = i; heap.push(o, d); }
    }
  }
  for (let k = order.length - 1; k > 0; k--) acc[up[order[k]]] += acc[order[k]];
  return { x: mesh.x, y: mesh.y, up, t, acc, order };
}

const put = (out: number[], x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, s0: number, s1: number, on0: number, on1: number, off0: number, off1: number, kind: number, wait = 0) => {
  out.push(x0, y0, x1, y1, x0, y0, x1, y1, r0, r1, s0, s1, on0, on1, off0, off1, kind, 0, wait, 0);
};

/** Flood from the depot. Returns vein records and the time (s) at which the front reaches any point. */
export function flood(depot: Pt, w: number, h: number, food: Pt[], lamps: Lamp[], seed: number, secs: number) {
  const m = 36, { mesh, pinned } = hexMesh(-m, -m, w + 2 * m, h + 2 * m, 11.5, seed + 31, 0.72, [depot]);
  const nz = noise2(seed + 3), fine = noise2(seed + 9);
  const tree = spread(mesh, pinned[0], seed, Infinity, (x, y) => {
    let near = 1; for (const f of food) near = Math.min(near, 0.55 + Math.hypot(x - f[0], y - f[1]) / 300);
    return near * (0.45 + 1.15 * nz(x / 130, y / 130) + 0.5 * fine(x / 38, y / 38)) * (1 + 7 * lightAt(lamps, x, y));
  });
  let max = 0; for (const i of tree.order) if (lightAt(lamps, tree.x[i], tree.y[i]) < 0.3) max = Math.max(max, tree.t[i]);
  const T = (i: number) => secs * Math.min(1.25, (tree.t[i] / max) ** 0.86), out: number[] = [];
  const fade = new Float64Array(tree.x.length);
  for (const i of tree.order) {
    // Wide veins outlive the fine ones, and every branch is drawn back from its tip towards its parent.
    const big = clamp(Math.log2(tree.acc[i]) / 9, 0, 1);
    const own = secs * 0.92 + 0.35 + 2.1 * big + 0.9 * nz(tree.x[i] / 90 + 7, tree.y[i] / 90), u = tree.up[i];
    fade[i] = u < 0 ? own : Math.min(own, fade[u]);
  }
  const w1 = (i: number) => Math.min(6.4, 0.75 + 0.3 * tree.acc[i] ** 0.47);
  for (const i of tree.order) {
    const u = tree.up[i]; if (u < 0) continue;
    if (lightAt(lamps, tree.x[i], tree.y[i]) > 0.55) continue;
    put(out, tree.x[u], tree.y[u], tree.x[i], tree.y[i], w1(i), w1(i), tree.t[u], tree.t[i], T(u), T(i), fade[u], fade[i], FLOOD);
  }
  const at = (p: Pt) => { let b = 0, bd = 1e9; for (const i of tree.order) { const d = (tree.x[i] - p[0]) ** 2 + (tree.y[i] - p[1]) ** 2; if (d < bd) { bd = d; b = i; } } return T(b); };
  return { veins: out, at };
}

/** A fan: a lobed sheet pushing outward from a point, veined behind the front. Birth is in lattice distance, 0..1. */
export function fan(f: Fan, seed: number, lamps: Lamp[], out: number[], kind = FAN, step = 6.2, wait = 0) {
  const R = f.reach, { mesh, pinned } = hexMesh(f.x - R * 1.1, f.y - R * 1.1, R * 2.2, R * 2.2, step, seed + 51, 0.8, [[f.x, f.y]]);
  const nz = noise2(seed + 41), fine = noise2(seed + 43);
  const tree = spread(mesh, pinned[0], seed, R, (x, y) => {
    const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
    let da = Math.atan2(dy, dx) - f.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    const off = d < step * 2 ? 0 : (Math.abs(da) / f.spread) ** 4;
    return (0.55 + 0.75 * nz(x / 48, y / 48) + 0.35 * fine(x / 17, y / 17)) * (1 + Math.min(off, 8)) * (1 + 14 * lightAt(lamps, x, y));
  });
  const w = (i: number) => Math.min(kind === HALO ? 2.6 : 6.5, 0.5 + 0.27 * tree.acc[i] ** 0.47);
  for (const i of tree.order) {
    const u = tree.up[i]; if (u < 0) continue;
    put(out, tree.x[u], tree.y[u], tree.x[i], tree.y[i], w(i), w(i), tree.t[u], tree.t[i], tree.t[u] / R, tree.t[i] / R, R, R, kind, wait);
  }
}

/** Where the settled mould keeps looking: outward from stations with open agar beside them. */
export function openFans(stations: Pt[], paths: Pt[][], w: number, h: number, lamps: Lamp[], seed: number, count: number): Fan[] {
  const r = rng(seed + 88), out: Fan[] = [];
  const pts = paths.flat();
  const cand: (Fan & { v: number })[] = [];
  for (const s of stations) for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI * 2 + r() * 0.3, d = 95, x = s[0] + Math.cos(ang) * d, y = s[1] + Math.sin(ang) * d;
    if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue;
    let room = 1e9;
    for (const p of pts) room = Math.min(room, Math.hypot(p[0] - x, p[1] - y));
    for (const o of stations) if (o !== s) room = Math.min(room, dist(o, [x, y]) * 0.8);
    cand.push({ x: s[0], y: s[1], ang, reach: clamp(room * 1.7, 0, 170), spread: 0.75, v: room * (1 - lightAt(lamps, x, y)) });
  }
  cand.sort((a, b) => b.v - a.v);
  for (const c of cand) {
    if (out.length >= count || c.v < 52) break;
    if (out.some((o) => Math.hypot(o.x + Math.cos(o.ang) * 95 - c.x - Math.cos(c.ang) * 95, o.y + Math.sin(o.ang) * 95 - c.y - Math.sin(c.ang) * 95) < 230 || (o.x === c.x && o.y === c.y))) continue;
    out.push({ x: c.x, y: c.y, ang: c.ang, reach: c.reach, spread: c.spread });
  }
  return out;
}
