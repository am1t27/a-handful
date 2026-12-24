// The planner. An adaptive tube network after Tero et al., Science 327:439 (2010):
//   Q = D (p_i - p_j) / L     flux through a tube of conductivity D and length L
//   dD/dt = |Q|^g / (1 + |Q|^g) - D
// with a random pair of food sources as source and sink at every step, g = 1.8 and I0 near 2.
// Light multiplies the effective length of a tube and makes it decay sooner.
import { hexMesh } from './mesh.ts';
import { dist, lightAt, noise2, polyLength, resample, rng, type Lamp, type Pt } from './util.ts';

export type Edge = { a: number; b: number; path: Pt[]; flow: number; /** Length as planned, before the plan is fitted to a window. */ len?: number };
/** Nodes 0..stations-1 are stations, the rest are junctions the mould made for itself. */
export type Network = { nodes: Pt[]; stations: number; edges: Edge[]; I0: number; tries: number; D?: Float64Array };
export type Figures = { length: number; mst: number; cost: number; detour: number; links: number; spare: number };

const GAMMA = 1.8;

export function planNetwork(stations: Pt[], w: number, h: number, seed: number, lamps: Lamp[] = [], before?: Network, dense = 0, keepDoubles = false): Network {
  const n = stations.length;
  if (n < 2) return { nodes: stations.slice(), stations: n, edges: [], I0: 0, tries: 0 };
  if (dense) return grow(stations, w, h, seed, lamps, dense, undefined, true);
  // Under a lamp the plan starts from the tubes it already has, so only what must change does.
  if (before?.D) {
    const net = grow(stations, w, h, before.tries * 101 - 101 + seed, lamps, Math.max(before.I0 * 1.35, 2), before.D);
    net.tries = before.tries; net.I0 = before.I0;
    return net;
  }
  let I0 = 2, best: Network | null = null, bestScore = 1e9;
  const mst = mstLength(stations);
  // A handful of stations, or a row of them, is best served by something close to a tree.
  const plain = n < 6 || slender(stations);
  for (let t = 0; t < 4; t++) {
    const net = grow(stations, w, h, seed + t * 101, lamps, I0, undefined, keepDoubles);
    net.tries = t + 1;
    const c = net.edges.reduce((s, e) => s + polyLength(e.path), 0) / mst;
    const loops = net.edges.length - net.nodes.length + 1;
    const lit = lamps.length ? 0.35 : 0;
    const lo = plain ? 0 : 1.3, hi = (n < 6 ? 2 : 1.95) + lit, extra = net.nodes.length - n;
    const score = (c < lo ? lo - c : c > hi ? c - hi : 0) + (!plain && loops < 1 ? 0.5 : 0) + 0.3 * Math.max(0, extra - Math.max(1, n - 3));
    if (score < bestScore) { best = net; bestScore = score; }
    if (score === 0) break;
    I0 *= c > hi || extra > Math.max(1, n - 3) ? 0.62 : 1.5;
  }
  return best!;
}

function grow(stations: Pt[], w: number, h: number, seed: number, lamps: Lamp[], I0: number, warm?: Float64Array, keepDoubles = false): Network {
  const n = stations.length, r = rng(seed), step = 27;
  const { mesh, pinned } = hexMesh(-10, -10, w + 20, h + 20, step, 7 + seed, 0.62, stations);
  const N = mesh.x.length, M = mesh.len.length, D = new Float64Array(M), L = new Float64Array(M), decay = new Float64Array(M);
  const nz = noise2(seed);
  for (let e = 0; e < M; e++) {
    const a = mesh.ea[e], b = mesh.eb[e], mx = (mesh.x[a] + mesh.x[b]) / 2, my = (mesh.y[a] + mesh.y[b]) / 2;
    const lit = lightAt(lamps, mx, my);
    D[e] = warm ? Math.max(warm[e], 0.1) : 0.5 + 0.5 * r();
    L[e] = (mesh.len[e] / step) * (0.8 + 0.4 * nz(mx / 90, my / 90)) * (1 + 16 * lit);
    decay[e] = 1 + 1.2 * lit;
  }
  // Active sets shrink as tubes die, which keeps the solves cheap.
  let act = Int32Array.from({ length: M }, (_, e) => e);
  const p = new Float64Array(N), res = new Float64Array(N), z = new Float64Array(N), d = new Float64Array(N), q = new Float64Array(N), diag = new Float64Array(N);
  const C = new Float64Array(M), mean = new Float64Array(M);
  const steps = warm ? 130 : 170, dt = 0.12;
  let nodes = Int32Array.from({ length: N }, (_, i) => i);
  for (let it = 0; it < steps; it++) {
    const s = pinned[Math.floor(r() * n)];
    let t = s; while (t === s) t = pinned[Math.floor(r() * n)];
    // Conjugate gradients with a diagonal preconditioner on the Kirchhoff system.
    for (const i of nodes) { diag[i] = 1e-9; res[i] = 0; p[i] = 0; }
    for (const e of act) { const c = D[e] / L[e]; C[e] = c; diag[mesh.ea[e]] += c; diag[mesh.eb[e]] += c; }
    res[s] = I0; res[t] = -I0;
    let rz = 0;
    for (const i of nodes) { z[i] = res[i] / diag[i]; d[i] = z[i]; rz += res[i] * z[i]; }
    const stop = rz * (it < 40 ? 1e-3 : 1e-4);
    for (let k = 0; k < 160 && rz > stop; k++) {
      for (const i of nodes) q[i] = 1e-9 * d[i];
      for (const e of act) { const a = mesh.ea[e], b = mesh.eb[e], f = C[e] * (d[a] - d[b]); q[a] += f; q[b] -= f; }
      let dq = 0; for (const i of nodes) dq += d[i] * q[i];
      const al = rz / dq; let rz2 = 0;
      for (const i of nodes) { p[i] += al * d[i]; res[i] -= al * q[i]; z[i] = res[i] / diag[i]; rz2 += res[i] * z[i]; }
      const be = rz2 / rz; rz = rz2;
      for (const i of nodes) d[i] = z[i] + be * d[i];
    }
    for (const e of act) {
      const Q = Math.min(I0, Math.abs(C[e] * (p[mesh.ea[e]] - p[mesh.eb[e]]))), g = Q ** GAMMA;
      D[e] += dt * (g / (1 + g) - D[e] * decay[e]);
      if (it > steps - 60) mean[e] += D[e] / 59;
    }
    if (it % 6 === 5) {
      const alive = act.filter((e) => D[e] > 0.0015);
      if (alive.length < act.length && joined(alive, mesh.ea, mesh.eb, pinned, N)) {
        act = alive;
        const on = new Uint8Array(N);
        for (const e of act) { on[mesh.ea[e]] = 1; on[mesh.eb[e]] = 1; }
        nodes = nodes.filter((i) => on[i] === 1);
      }
    }
  }
  const net = tidy(stations, pinned, mesh, act, mean, step, seed, I0, keepDoubles);
  net.D = D;
  return net;
}

function joined(act: Int32Array, ea: Int32Array, eb: Int32Array, pins: number[], N: number) {
  const up = new Int32Array(N).map((_, i) => i);
  const find = (i: number) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (const e of act) up[find(ea[e])] = find(eb[e]);
  const r = find(pins[0]);
  return pins.every((p) => find(p) === r);
}

/** Shortest way between the ends of a link without using it, as link numbers. */
function wayRound(count: number, edges: Edge[], L: number[], skip: number): number[] | null {
  const d = new Array<number>(count).fill(Infinity), via = new Array<number>(count).fill(-1), done = new Array<boolean>(count).fill(false); d[edges[skip].a] = 0;
  for (; ;) {
    let u = -1; for (let i = 0; i < count; i++) if (!done[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0) return null; if (u === edges[skip].b) break; done[u] = true;
    edges.forEach((e, i) => { if (i === skip) return; const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v >= 0 && d[u] + L[i] < d[v]) { d[v] = d[u] + L[i]; via[v] = i; } });
  }
  const out: number[] = []; for (let n = edges[skip].b; n !== edges[skip].a;) { out.push(via[n]); n = edges[via[n]].a === n ? edges[via[n]].b : edges[via[n]].a; }
  return out;
}

function slender(p: Pt[]) {
  const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length;
  let a = 0, b = 0, c = 0; for (const q of p) { a += (q[0] - mx) ** 2; b += (q[0] - mx) * (q[1] - my); c += (q[1] - my) ** 2; }
  const m = (a + c) / 2, d = Math.hypot((a - c) / 2, b); return Math.sqrt(Math.max(0, m - d) / (m + d)) < 0.14;
}

type W = { a: number; b: number; ids: number[]; flow: number };

function tidy(stations: Pt[], pinned: number[], mesh: ReturnType<typeof hexMesh>['mesh'], act: Int32Array, D: Float64Array, step: number, seed: number, I0: number, keepDoubles: boolean): Network {
  const n = stations.length;
  // Keep the strongest tubes, then whatever else is needed so that every station is served.
  const order = Array.from(act).sort((a, b) => D[b] - D[a]);
  const parent = new Map<number, number>();
  const find = (i: number): number => { let r = i; while ((parent.get(r) ?? r) !== r) r = parent.get(r)!; let c = i; while (c !== r) { const k = parent.get(c) ?? c; parent.set(c, r); c = k; } return r; };
  const keep = new Set<number>();
  for (const e of order) {
    const a = find(mesh.ea[e]), b = find(mesh.eb[e]);
    if (D[e] > 0.055) { keep.add(e); if (a !== b) parent.set(a, b); }
    else if (a !== b) { keep.add(e); parent.set(a, b); }
  }
  const adj = new Map<number, Set<number>>(); // node -> neighbour nodes
  const flow = new Map<string, number>();
  const key = (a: number, b: number) => (a < b ? a + '_' + b : b + '_' + a);
  const link = (a: number, b: number, f: number) => {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Set()); if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b); adj.get(b)!.add(a); flow.set(key(a, b), Math.max(f, flow.get(key(a, b)) ?? 0));
  };
  for (const e of keep) link(mesh.ea[e], mesh.eb[e], D[e]);
  const pin = new Map(pinned.map((p, i) => [p, i]));
  const cut = (a: number, b: number) => { adj.get(a)?.delete(b); adj.get(b)?.delete(a); };
  const prune = () => {
    const q = [...adj.keys()].filter((k) => adj.get(k)!.size <= 1 && !pin.has(k));
    while (q.length) { const k = q.pop()!; const s = adj.get(k); if (!s) continue; for (const o of [...s]) { cut(k, o); if (adj.get(o)!.size <= 1 && !pin.has(o)) q.push(o); } adj.delete(k); }
  };
  prune();
  // Lattice triangles: drop the weakest side.
  for (const a of [...adj.keys()]) for (const b of [...(adj.get(a) ?? [])]) for (const c of [...(adj.get(b) ?? [])]) {
    if (c === a || !adj.get(a)?.has(b) || !adj.get(b)?.has(c) || !adj.get(a)?.has(c)) continue;
    const t = [[a, b], [b, c], [a, c]].sort((u, v) => flow.get(key(u[0], u[1]))! - flow.get(key(v[0], v[1]))!)[0];
    cut(t[0], t[1]);
  }
  prune();

  const X = (i: number): Pt => [mesh.x[i], mesh.y[i]];
  // Chains between stations and junctions.
  const chains = (): W[] => {
    const isNode = (i: number) => pin.has(i) || adj.get(i)!.size !== 2;
    const out: W[] = [], seen = new Set<string>();
    for (const s of adj.keys()) {
      if (!isNode(s)) continue;
      for (const f of adj.get(s)!) {
        if (seen.has(s + '>' + f)) continue;
        const ids = [s, f]; let fl = flow.get(key(s, f))!, cnt = 1, prev = s, cur = f;
        while (!isNode(cur)) { const nx = [...adj.get(cur)!].find((o) => o !== prev)!; fl += flow.get(key(cur, nx))!; cnt++; prev = cur; cur = nx; ids.push(cur); }
        seen.add(s + '>' + f); seen.add(cur + '>' + prev);
        out.push({ a: s, b: cur, ids, flow: fl / cnt });
      }
    }
    return out;
  };
  // Remove slivers: self loops, twin chains, and small faces between near-parallel chains.
  for (let pass = 0; pass < 6; pass++) {
    const cs = chains(); let changed = false;
    const drop = (c: W) => { for (let i = 1; i < c.ids.length; i++) cut(c.ids[i - 1], c.ids[i]); changed = true; };
    const L = (c: W) => polyLength(c.ids.map(X));
    const loop = cs.find((c) => c.a === c.b);
    if (loop) drop(loop);
    else {
      const byPair = new Map<string, W>();
      for (const c of cs) {
        const k = key(c.a, c.b), o = byPair.get(k);
        if (o) { const weak = o.flow < c.flow ? o : c; if (L(o) + L(c) < 420) { drop(weak); break; } } else byPair.set(k, c);
      }
      if (!changed) {
        outer: for (const c of cs) for (const d of cs) for (const e of cs) {
          if (c === d || d === e || c === e || c.b !== (d.a === c.b ? d.a : d.b)) continue;
          const far = d.a === c.b ? d.b : d.a;
          if (key(far, c.a) !== key(e.a, e.b)) continue;
          if (L(c) + L(d) + L(e) < 230) { drop([c, d, e].sort((u, v) => u.flow - v.flow)[0]); break outer; }
        }
      }
    }
    prune();
    if (!changed) break;
  }

  // Contract to a graph, merging junctions that sit on top of a station or of each other.
  let cs = chains();
  const nodes: Pt[] = stations.map((s) => [s[0], s[1]]), id = new Map<number, number>(pinned.map((p, i) => [p, i]));
  for (const c of cs) for (const k of [c.a, c.b]) if (!id.has(k)) { id.set(k, nodes.length); nodes.push(X(k)); }
  let edges: Edge[] = cs.map((c) => ({ a: id.get(c.a)!, b: id.get(c.b)!, path: c.ids.map(X), flow: c.flow }));
  for (; ;) {
    let m: Edge | null = null, ml = step * 1.9;
    for (const e of edges) { if (e.a < n && e.b < n) continue; const l = polyLength(e.path); if (l < ml) { ml = l; m = e; } }
    if (!m) break;
    const into = m.a < n ? m.a : m.b < n ? m.b : m.a, from = into === m.a ? m.b : m.a;
    if (into >= n) nodes[into] = [(nodes[into][0] + nodes[from][0]) / 2, (nodes[into][1] + nodes[from][1]) / 2];
    edges = edges.filter((e) => e !== m);
    for (const e of edges) {
      if (e.a === from) e.a = into; if (e.b === from) e.b = into;
      if (e.a === into) e.path[0] = [...nodes[into]] as Pt;
      if (e.b === into) e.path[e.path.length - 1] = [...nodes[into]] as Pt;
    }
    edges = edges.filter((e) => e.a !== e.b || polyLength(e.path) > 200);
  }
  // Two tubes between the same two places are one line on a map: the stronger is kept.
  edges.sort((a, b) => b.flow - a.flow);
  const twins = () => { edges = edges.filter((e, i) => !edges.some((o, j) => j < i && key(o.a, o.b) === key(e.a, e.b))); };
  edges = edges.filter((e, i) => !edges.some((o, j) => j < i && key(o.a, o.b) === key(e.a, e.b)) && e.a !== e.b);
  const straighten = () => { for (let round = 0; round < 3; round++) {
  for (let k = n; k < nodes.length; k++) {
    for (; ;) {
      const inc = edges.filter((e) => e.a === k || e.b === k);
      if (inc.length === 1) { edges = edges.filter((e) => e !== inc[0]); break; }
      if (inc.length !== 2) break;
      const [u, v] = inc;
      const pu = u.b === k ? u.path : u.path.slice().reverse(), pv = v.a === k ? v.path : v.path.slice().reverse();
      const na = u.b === k ? u.a : u.b, nb = v.a === k ? v.b : v.a;
      edges = edges.filter((e) => e !== u && e !== v);
      if (na !== nb) edges.push({ a: na, b: nb, path: pu.concat(pv.slice(1)), flow: (u.flow + v.flow) / 2 });
      break;
    }
  }
  twins();
  } };
  straighten();
  // Rungs and doubled track: a link that shadows another way round between the same two places goes.
  if (!keepDoubles) for (let round = 0; round < 12; round++) {
    const L = edges.map((e) => polyLength(e.path)); let drop = -1;
    for (const i of edges.map((_, k) => k).sort((a, b) => edges[a].flow - edges[b].flow)) {
      const e = edges[i], alt = wayRound(nodes.length, edges, L, i); if (!alt) continue;
      const pts = alt.flatMap((k) => edges[k].path), far = Math.max(...e.path.map((p) => Math.min(...pts.map((q) => dist(p, q)))));
      if (far < 46 || (e.a >= n && e.b >= n && L[i] < 62)) { drop = i; break; }
    }
    if (drop < 0) break;
    edges.splice(drop, 1); straighten();
  }
  const used = nodes.map((_, i) => i < n || edges.some((e) => e.a === i || e.b === i));
  const map: number[] = []; const out: Pt[] = [];
  nodes.forEach((p, i) => { map[i] = out.length; if (used[i]) out.push(p); });
  edges = edges.map((e) => ({ ...e, a: map[e.a], b: map[e.b] }));
  relax(out, n, edges, seed);
  return { nodes: out, stations: n, edges, I0, tries: 1 };
}

/** Tension: tubes shorten and junctions slide to where the pulls balance. A little waver stays in. */
function relax(nodes: Pt[], n: number, edges: Edge[], seed: number) {
  for (const e of edges) e.path = resample(e.path, Math.max(3, Math.round(polyLength(e.path) / 13) + 1));
  for (let it = 0; it < 26; it++) {
    const pull: Pt[] = nodes.map(() => [0, 0]), deg = nodes.map(() => 0);
    for (const e of edges) {
      const p = e.path, q = p.map((v) => [v[0], v[1]] as Pt);
      for (let i = 1; i < p.length - 1; i++) { q[i][0] += 0.5 * ((p[i - 1][0] + p[i + 1][0]) / 2 - p[i][0]); q[i][1] += 0.5 * ((p[i - 1][1] + p[i + 1][1]) / 2 - p[i][1]); }
      e.path = q;
      const k = Math.min(3, p.length - 1);
      pull[e.a][0] += p[k][0]; pull[e.a][1] += p[k][1]; deg[e.a]++;
      pull[e.b][0] += p[p.length - 1 - k][0]; pull[e.b][1] += p[p.length - 1 - k][1]; deg[e.b]++;
    }
    for (let i = n; i < nodes.length; i++) if (deg[i]) { nodes[i][0] += 0.35 * (pull[i][0] / deg[i] - nodes[i][0]); nodes[i][1] += 0.35 * (pull[i][1] / deg[i] - nodes[i][1]); }
    for (const e of edges) { e.path[0] = [...nodes[e.a]] as Pt; e.path[e.path.length - 1] = [...nodes[e.b]] as Pt; }
  }
  const nx = noise2(seed + 11), ny = noise2(seed + 23);
  for (const e of edges) {
    const L = polyLength(e.path), m = Math.max(3, Math.round(L / 8) + 1);
    const p = resample(e.path, m);
    for (let i = 1; i < m - 1; i++) {
      const k = Math.min(1, Math.min(i, m - 1 - i) / 6), [x, y] = p[i];
      p[i] = [x + k * 11 * (nx(x / 46, y / 46) - 0.5), y + k * 11 * (ny(x / 46, y / 46) - 0.5)];
    }
    e.path = p;
  }
}

export function mstLength(pts: Pt[]) {
  const n = pts.length; if (n < 2) return 0;
  const d = pts.map((p) => dist(p, pts[0])), done = pts.map((_, i) => i === 0);
  let s = 0;
  for (let k = 1; k < n; k++) {
    let b = -1; for (let i = 0; i < n; i++) if (!done[i] && (b < 0 || d[i] < d[b])) b = i;
    s += d[b]; done[b] = true;
    for (let i = 0; i < n; i++) d[i] = Math.min(d[i], dist(pts[i], pts[b]));
  }
  return s;
}

/** Shortest track distances from one node to all others. */
export function distances(net: Network, from: number) {
  const d = net.nodes.map(() => Infinity), done = net.nodes.map(() => false);
  const len = net.edges.map((e) => e.len ?? polyLength(e.path));
  d[from] = 0;
  for (; ;) {
    let b = -1; for (let i = 0; i < d.length; i++) if (!done[i] && d[i] < Infinity && (b < 0 || d[i] < d[b])) b = i;
    if (b < 0) return d;
    done[b] = true;
    net.edges.forEach((e, i) => { if (e.a === b) d[e.b] = Math.min(d[e.b], d[b] + len[i]); else if (e.b === b) d[e.a] = Math.min(d[e.a], d[b] + len[i]); });
  }
}

export function connected(net: Network, without = -1) {
  const adj: number[][] = net.nodes.map(() => []);
  net.edges.forEach((e, i) => { if (i !== without) { adj[e.a].push(e.b); adj[e.b].push(e.a); } });
  const seen = new Set([0]), q = [0];
  while (q.length) for (const o of adj[q.pop()!]) if (!seen.has(o)) { seen.add(o); q.push(o); }
  for (let i = 0; i < net.stations; i++) if (!seen.has(i)) return false;
  return true;
}

/**
 * length: all track. mst: straight-line minimum spanning tree of the same stations. cost: length / mst.
 * detour: mean over station pairs of track distance / straight distance.
 * links: tubes between stations or junctions. spare: how many of them can each be cut, one at a time, with every station still served.
 */
export function figures(net: Network): Figures {
  const length = net.edges.reduce((s, e) => s + polyLength(e.path), 0), mst = mstLength(net.nodes.slice(0, net.stations));
  let sum = 0, c = 0;
  for (let i = 0; i < net.stations; i++) {
    const d = distances(net, i);
    for (let j = i + 1; j < net.stations; j++) { sum += d[j] / Math.max(1, dist(net.nodes[i], net.nodes[j])); c++; }
  }
  let spare = 0; net.edges.forEach((_, i) => { if (connected(net, i)) spare++; });
  return { length, mst, cost: mst ? length / mst : 0, detour: c ? sum / c : 0, links: net.edges.length, spare };
}
