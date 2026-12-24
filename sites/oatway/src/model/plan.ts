// Everything the page needs to draw a plan, as flat vein records. Runs in a worker, and in Node for the tests.
import { fan, flood, openFans, FAN, HALO, STRIDE, TRACE, TUBE, type Fan } from './explore.ts';
import { figures, planNetwork, type Edge, type Figures, type Network } from './network.ts';
import { clamp, dist, lightAt, noise2, polyLength, resample, rng, type Lamp, type Pt } from './util.ts';

export type Ask = {
  stations: Pt[]; w: number; h: number;
  /** Part of the dish the plan is laid in: x, y, width, height. All of it if left out. */
  box?: [number, number, number, number];
  /** Proportions the plan is made in. They do not follow the window, so the same oats always give the same railway. */
  pw?: number; ph?: number; seed: number; lamps: Lamp[];
  fans?: Fan[]; fanCount?: number; bold?: number; shoots?: number;
  /** Seconds the first search takes; 0 skips it. */
  secs: number;
  /** Teaching states: every tube equally wide, or a mesh that has not been pruned yet. */
  even?: boolean; dense?: number;
  /** A network worked out beforehand: only the veins around it are grown. */
  net?: Network;
};
type Group = { key: string; at: number; n: number };
export type Plan = {
  net: Network; figures: Figures; fans: Fan[];
  /** The network before it was fitted to the window. Stays in the worker. */
  canon?: Network;
  body: Float32Array;                 // fans, halos, shoots, then tubes
  groups: Group[]; tubeStart: number; spans: [number, number][];
};

export function search(a: Ask) {
  if (!a.secs || !a.stations.length) return { veins: new Float32Array(0), at: (_: Pt) => -99 };
  const f = flood(a.stations[0], a.w, a.h, a.stations, a.lamps, a.seed, a.secs);
  return { veins: Float32Array.from(f.veins), at: f.at };
}

/** The plan itself, in its own proportions. */
export function canonical(a: Ask, from?: Network): Network {
  const [bx, by, bw, bh] = a.box ?? [0, 0, a.w, a.h], pw = a.pw ?? a.w, ph = a.ph ?? a.h, kx = pw / bw, ky = ph / bh;
  return planNetwork(a.stations.map((p): Pt => [(p[0] - bx) * kx, (p[1] - by) * ky]), pw, ph, a.seed, a.lamps.map((l) => ({ x: (l.x - bx) * kx, y: (l.y - by) * ky, r: l.r })), from, a.dense);
}
export function canonKey(a: Ask) { const [bx, by, bw, bh] = a.box ?? [0, 0, a.w, a.h], pw = a.pw ?? a.w, ph = a.ph ?? a.h, f = (x: number) => Math.round(x * 2000); return JSON.stringify([Math.round(pw), Math.round(ph), a.seed, a.dense ?? 0, a.stations.map((p) => [f((p[0] - bx) / bw), f((p[1] - by) / bh)]), a.lamps.map((l) => [f((l.x - bx) / bw), f((l.y - by) / bh), Math.round(l.r)])]); }

export function makePlan(a: Ask, at: (p: Pt) => number, before?: Plan, made?: Network): Plan {
  const canon = a.net ?? made ?? canonical(a), [bx, by, bw, bh] = a.net || !a.box ? [0, 0, a.w, a.h] : a.box, ux = bw / (a.net ? a.w : a.pw ?? a.w), uy = bh / (a.net ? a.h : a.ph ?? a.h), fitTo = (p: Pt): Pt => [bx + p[0] * ux, by + p[1] * uy];
  const net: Network = { ...canon, D: undefined, nodes: canon.nodes.map(fitTo), edges: canon.edges.map((e) => ({ ...e, path: e.path.map(fitTo), len: polyLength(e.path) })) };
  const bold = a.bold ?? 1, out: number[] = [], groups: Group[] = [], paths = net.edges.map((e) => e.path);
  const group = (key: string, f: () => void) => { const at0 = out.length / STRIDE; f(); groups.push({ key, at: at0, n: out.length / STRIDE - at0 }); };
  const lit = (f: Fan) => lightAt(a.lamps, f.x + Math.cos(f.ang) * f.reach * 0.5, f.y + Math.sin(f.ang) * f.reach * 0.5) > 0.5;
  const kept = before && !a.fans ? before.fans.filter((f) => a.stations.some((s) => s[0] === f.x && s[1] === f.y) && !paths.some((p) => p.some((q) => dist(q, [f.x + Math.cos(f.ang) * f.reach * 0.6, f.y + Math.sin(f.ang) * f.reach * 0.6]) < 34))) : [];
  const fans = (a.fans ?? (kept.length > 1 ? kept : openFans(a.stations, paths, a.w, a.h, a.lamps, a.seed, a.fanCount ?? 4))).map((f) => ({ ...f, seed: f.seed ?? a.seed + ((f.x * 3 + f.y) | 0) }));
  for (const f of fans) if (!lit(f)) group(`fan ${f.x | 0} ${f.y | 0}`, () => fan(f, f.seed!, a.lamps, out, FAN, f.step ?? 7.5, at([f.x, f.y]) + 0.9));
  // A few thin veins feel over each oat, and small shoots leave the tubes between stations.
  for (const s of a.stations) group(`oat ${s[0] | 0} ${s[1] | 0}`, () => { const k0 = (s[0] * 7 + s[1]) | 0; for (let k = 0; k < 4; k++) fan({ x: s[0], y: s[1], ang: k0 + k * 1.57, reach: 36 * Math.sqrt(bold), spread: 0.4 }, a.seed + k0 + k, [], out, HALO, 5.4, at(s)); });
  if (a.shoots !== 0) for (const e of net.edges) {
    const m = e.path.length, mid = e.path[m >> 1], r = rng(((mid[0] * 13 + mid[1] * 7) | 0) + a.seed);
    group(`shoot ${mid[0] | 0} ${mid[1] | 0}`, () => {
      for (let k = 6 + Math.floor(r() * 8); k < m - 6; k += Math.floor((9 + r() * 16) / (a.shoots ?? 1))) {
        const side = r() < 0.5 ? 1 : -1, p = e.path[k], q = e.path[k + 1], t = Math.atan2(q[1] - p[1], q[0] - p[0]);
        // No two alike: some are small bushes, some long bare threads, some only buds.
        const kind = r(), reach = kind < 0.4 ? 34 + 62 * r() ** 1.6 : kind < 0.75 ? 70 + 75 * r() : 14 + 14 * r();
        fan({ x: p[0], y: p[1], ang: t + side * (0.5 + r() * 1), reach: reach * bold, spread: kind < 0.4 ? 0.35 + 0.4 * r() : kind < 0.75 ? 0.13 + 0.12 * r() : 0.8 }, a.seed + ((p[0] * 5 + p[1]) | 0), a.lamps, out, HALO, kind < 0.4 ? 6 : 8.5, at(p) + 0.8);
      }
    });
  }
  const tubeStart = out.length / STRIDE, spans: [number, number][] = [];
  const top = Math.max(1e-6, ...net.edges.map((e) => e.flow)), lump = noise2(a.seed + 61);
  let sBase = 0;
  for (const e of net.edges) {
    const n = Math.max(6, Math.round(polyLength(e.path) / 9)), p = resample(e.path, n + 1), first = out.length / STRIDE;
    const width = bold * (a.even ? 4.2 : a.dense ? 2 + 3 * clamp(e.flow, 0, 1) : 2.6 + 7.4 * clamp(e.flow / top, 0, 1) ** 1.15);
    // Tubes thin a little as they climb on to an oat, and flare where they join each other.
    const end = (u: number, node: number) => (node < net.stations ? 1 - 0.3 * Math.exp(-((u / (15 * bold)) ** 2)) : 1 + 0.25 * Math.exp(-u / 15));
    const rad = (i: number) => width * end(i * 9, e.a) * end((n - i) * 9, e.b) * (0.86 + 0.3 * lump(p[i][0] / 30, p[i][1] / 30));
    const t = p.map(at);
    let s = sBase;
    for (let i = 0; i < n; i++) {
      const d = dist(p[i], p[i + 1]);
      out.push(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], rad(i), rad(i + 1), s, s + d, t[i] + 0.3, t[i + 1] + 0.3, 1e6, 1e6, TUBE, 0, 0, 0);
      s += d;
    }
    sBase += 137;
    spans.push([first, n]);
  }
  return { net, figures: figures(canon), canon, fans, body: Float32Array.from(out), groups, tubeStart, spans };
}

/** Old and new plan in one buffer. Where they agree they cross-fade, elsewhere the old withdraws and the new grows. */
export function between(o: Plan, n: Plan, from: Pt | null): Float32Array {
  const S = STRIDE, parts: Float32Array[] = [];
  const oldG = new Map(o.groups.map((g) => [g.key, g]));
  const slice = (p: Plan, at: number, c: number) => p.body.slice(at * S, (at + c) * S);
  const mark = (d: Float32Array, mode: number, z: number) => { for (let i = 0; i < d.length; i += S) { d[i + 17] = mode * 8; d[i + 18] = -99; d[i + 19] = z; } return d; };
  for (const g of n.groups) {
    const d = slice(n, g.at, g.n), q = oldG.get(g.key), e = q && slice(o, q.at, q.n);
    if (e && e.length === d.length && e.every((v, i) => i % S >= 12 || v === d[i])) { parts.push(mark(d, 0, 0)); oldG.delete(g.key); } else parts.push(mark(d, 3, 0.7));
  }
  for (const g of oldG.values()) parts.push(mark(slice(o, g.at, g.n), 4, 0.1));
  const near = (net: Network) => { const pts = net.edges.flatMap((e) => e.path); return (x: number, y: number) => { let b = 1e9; for (const p of pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < b) b = d; } return Math.sqrt(b); }; };
  const nearO = near(o.net), nearN = near(n.net);
  for (const [first, c] of o.spans) {
    const d = slice(o, first, c);
    for (let i = 0; i < c; i++) {
      const k = i * S, same = nearN((d[k] + d[k + 2]) / 2, (d[k + 1] + d[k + 3]) / 2) < 8;
      d[k + 12] = d[k + 13] = -99; d[k + 17] = same ? 16 : 32;
      const z = (x: number, y: number) => (from ? clamp(dist([x, y], from) / 420, 0, 1) : 0.4);
      d[k + 18] = z(d[k], d[k + 1]); d[k + 19] = z(d[k + 2], d[k + 3]);
    }
    parts.push(d);
  }
  for (const [first, c] of n.spans) {
    const d = slice(n, first, c), same = Array.from({ length: c }, (_, i) => nearO((d[i * S] + d[i * S + 2]) / 2, (d[i * S + 1] + d[i * S + 3]) / 2) < 8);
    // Growth starts from whichever end already touches living tube.
    const far = new Float64Array(c + 1).fill(1e9); if (!same.some(Boolean)) { far[0] = 0; far[c] = 0; }
    same.forEach((v, i) => { if (v) far[i] = far[i + 1] = 0; });
    if (!same[0]) far[0] = Math.min(far[0], 6); if (!same[c - 1]) far[c] = Math.min(far[c], 6);
    for (let i = 1; i <= c; i++) far[i] = Math.min(far[i], far[i - 1] + 1); for (let i = c - 1; i >= 0; i--) far[i] = Math.min(far[i], far[i + 1] + 1);
    const top = Math.max(18, ...far);
    for (let i = 0; i < c; i++) { const k = i * S; d[k + 12] = d[k + 13] = -99; d[k + 17] = same[i] ? 8 : 24; d[k + 18] = far[i] / top; d[k + 19] = far[i + 1] / top; }
    parts.push(d);
  }
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0)); let q = 0; for (const p of parts) { out.set(p, q); q += p.length; }
  return out;
}

/** Lay a tube along its published path, keeping a sample on every bend so corners are not cut. */
export function alongMap(path: Pt[], n: number): Pt[] {
  const L = polyLength(path), out: Pt[] = [path[0]]; let left = n, rest = L;
  for (let i = 1; i < path.length; i++) {
    const d = dist(path[i - 1], path[i]), c = i === path.length - 1 ? left : Math.max(1, Math.min(left - (path.length - 1 - i), Math.round((left * d) / rest)));
    for (let k = 1; k <= c; k++) out.push([path[i - 1][0] + ((path[i][0] - path[i - 1][0]) * k) / c, path[i - 1][1] + ((path[i][1] - path[i - 1][1]) * k) / c]);
    left -= c; rest -= d;
  }
  return out;
}
export type { Edge };

/** The two later teaching states, from the same oats: a mesh in which some tubes are winning, and what is left, with faint traces of the rest. */
export function teach(a: Ask): { mesh: Float32Array; meshFlat: Float32Array; thin: Float32Array } {
  const early = makePlan({ ...a, dense: 9, even: true }, () => -99), late = makePlan(a, () => -99), S = STRIDE;
  const pts = late.net.edges.flatMap((e) => e.path), traces: number[] = [], bold = a.bold ?? 1;
  // In the mesh every tube starts equally wide. Those the plan will keep swell to more than their final width, the rest shrink.
  const mesh = early.body.slice();
  // Decided link by link, so that a tube has one width from end to end.
  for (const [first, c] of early.spans) {
    let near = 0, sum = 0;
    for (let i = first * S; i < (first + c) * S; i += S) { let bd = 1e9, r = 0; for (const [f2, c2] of late.spans) for (let k = f2 * S; k < (f2 + c2) * S; k += S) { const d = (late.body[k] - mesh[i]) ** 2 + (late.body[k + 1] - mesh[i + 1]) ** 2; if (d < bd) { bd = d; r = late.body[k + 8]; } } if (bd < 700) { near++; sum += r; } }
    const wide = near > c * 0.62 ? Math.max((sum / near) * 1.3, 8 * bold) : 1.5 * bold;
    for (let i = first; i < first + c; i++) { const u = (q: number) => wide * (1 - 0.18 * Math.exp(-(((Math.min(q, c - q) * 9) / 16) ** 2))); mesh[i * S + 17] = 40; mesh[i * S + 14] = u(i - first); mesh[i * S + 15] = u(i - first + 1); }
  }
  for (const [first, c] of early.spans) for (let i = first; i < first + c; i++) {
    const d = early.body.slice(i * S, (i + 1) * S), mx = (d[0] + d[2]) / 2, my = (d[1] + d[3]) / 2;
    if (Math.min(...pts.map((p) => (p[0] - mx) ** 2 + (p[1] - my) ** 2)) < 100) continue;
    d[16] = TRACE; d[8] = d[9] = 5.5; for (const v of d) traces.push(v);
  }
  const thin = new Float32Array(traces.length + late.body.length); thin.set(traces); thin.set(late.body, traces.length);
  const meshFlat = mesh.slice(); for (let i = early.tubeStart * S; i < meshFlat.length; i += S) { meshFlat[i + 8] = meshFlat[i + 14]; meshFlat[i + 9] = meshFlat[i + 15]; meshFlat[i + 17] = 0; }
  return { mesh, meshFlat, thin };
}
