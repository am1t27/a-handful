// From living tubes to a published map. The layout is solved once, on a square grid: every link is drawn with
// horizontal, vertical and 45 degree strokes only, and simulated annealing looks for the arrangement with no
// crossings, no crowding and the least disagreement with the dish. That one layout is then fitted to every
// sheet it appears on (the dish, the poster, the PNG); only the names are placed again for each.
import { assignLines, nodesOf, type Line } from './lines.ts';
import { rng, type Pt } from './util.ts';

type Size = { w: number; h: number; w2: number; h2: number };
export type Sheet = {
  /** Free area in px, and the name sizes in px: on one line, and broken over two. */
  box: [number, number, number, number]; labels: Size[]; stroke: number;
  /** Smallest factor the names may be set at when space is short. */
  least: number;
  /** The sheet may be cut to the plan: its box is the most it can take, this the least height. */
  cut?: number;
  /** Line name plates: height, and width for each line. */
  tag: { h: number; w: number[] };
};
export type MetroIn = { nodes: Pt[]; stations: number; edges: { a: number; b: number; path: Pt[] }[]; w: number; h: number; sheets: Sheet[]; seed: number; keep?: Layout };
/** The one answer, in grid steps. */
export type Layout = { x: number[]; y: number[]; bend: number[]; lines: Line[] };
export type Label = { x: number; y: number; w: number; h: number; lines: 1 | 2; dir: number };
export type Stop = { at: Pt; to: Pt; kind: 'tick' | 'end' | 'change'; dir: Pt; line: number };
export type Tag = { x: number; y: number; w: number; h: number; line: number };
export type Metro = {
  nodes: Pt[]; paths: Pt[][];
  /** For each link the line whose colour it takes, and for each line its drawn course and that course before it steps aside. */
  owner: number[]; courses: { line: number; path: Pt[]; base: Pt[]; /** Points that keep a sharp corner because a stop stands there. */ sharp: boolean[]; shared: boolean }[]; lineCount: number;
  stops: Stop[]; labels: Label[]; labelScale: number; tags: Tag[]; stroke: number;
  /** The box after cutting. */
  box: [number, number, number, number];
  faults: { crossings: number; overlaps: number; angles: number; tags: number };
};

type Seg = [number, number, number, number];
export const DIRS: Pt[] = [[1, 0], [-1, 0], [0.7071, -0.7071], [0.7071, 0.7071], [-0.7071, -0.7071], [-0.7071, 0.7071], [0, -1], [0, 1]];

function segDist(a: Seg, b: Seg) {
  // Zero when they cross.
  const d1x = a[2] - a[0], d1y = a[3] - a[1], d2x = b[2] - b[0], d2y = b[3] - b[1], rx = b[0] - a[0], ry = b[1] - a[1];
  const den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) > 1e-9) { const t = (rx * d2y - ry * d2x) / den, u = (rx * d1y - ry * d1x) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0; }
  return Math.min(ptSeg(a[0], a[1], b), ptSeg(a[2], a[3], b), ptSeg(b[0], b[1], a), ptSeg(b[2], b[3], a));
}
function ptSeg(x: number, y: number, s: Seg) {
  const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / l)) : 0;
  return Math.hypot(x - s[0] - t * dx, y - s[1] - t * dy);
}

/** Octilinear route between grid points. v: 0 diagonal first, 1 straight first, 2 straight-diagonal-straight, 3 diagonal-straight-diagonal. */
function route(ax: number, ay: number, bx: number, by: number, v: number): Pt[] {
  const dx = bx - ax, dy = by - ay, m = Math.min(Math.abs(dx), Math.abs(dy)), sx = Math.sign(dx), sy = Math.sign(dy);
  if (!m || Math.abs(dx) === Math.abs(dy)) return [[ax, ay], [bx, by]];
  const long = Math.abs(dx) > Math.abs(dy), rest = Math.abs(Math.abs(dx) - Math.abs(dy)), ox = long ? sx : 0, oy = long ? 0 : sy;
  if (v === 0) return [[ax, ay], [ax + sx * m, ay + sy * m], [bx, by]];
  if (v === 1) return [[ax, ay], [bx - sx * m, by - sy * m], [bx, by]];
  if (v === 2) return [[ax, ay], [ax + (ox * rest) / 2, ay + (oy * rest) / 2], [bx - (ox * rest) / 2, by - (oy * rest) / 2], [bx, by]];
  return [[ax, ay], [ax + (sx * m) / 2, ay + (sy * m) / 2], [bx - (sx * m) / 2, by - (sy * m) / 2], [bx, by]];
}
const segs = (p: Pt[]): Seg[] => { const o: Seg[] = []; for (let i = 1; i < p.length; i++) o.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]]); return o; };
const oct = (x: number, y: number) => ((Math.round(Math.atan2(y, x) / (Math.PI / 4)) % 8) + 8) % 8;

export function solveMetro(inp: MetroIn): { layout: Layout; sheets: Metro[] } {
  const lines = inp.keep?.lines ?? assignLines(inp.nodes, inp.stations, inp.edges);
  const worth = (m: Metro) => m.faults.crossings * 40 + m.faults.overlaps * 10 + m.faults.angles * 10 + m.faults.tags * 3 + (1 - m.labelScale);
  if (inp.keep) {
    // Same map, but the names or the sheet may have changed: set them as large as they fit. Solve again only if they cannot fit at all.
    const sheets = inp.sheets.map((s) => [0, 3, 5, 7].map((k) => fitSheet(inp, inp.keep!, s, k)).reduce((a, b) => (worth(b) < worth(a) ? b : a)));
    if (sheets.every((m) => !m.faults.overlaps)) return { layout: inp.keep, sheets };
  }
  let best: { layout: Layout; sheets: Metro[] } | null = null, score = 1e9;
  for (let k = 0; k < 14; k++) {
    const layout = attempt(inp, lines, inp.seed + k * 977, k), sheets = inp.sheets.map((s) => fitSheet(inp, layout, s, k));
    const v = sheets.reduce((t, m) => t + worth(m), 0);
    if (v < score) { score = v; best = { layout, sheets }; }
    if (v < 0.01) break;
  }
  return best!;
}

function attempt(inp: MetroIn, lines: Line[], seed: number, k: number): Layout {
  // Solved in the space the tightest sheet allows, so that it fits all of them.
  const box = [0, 0, Math.min(...inp.sheets.map((s) => s.box[2] - s.box[0])), Math.min(...inp.sheets.map((s) => s.box[3] - s.box[1]))], labels = inp.sheets.flatMap((s) => s.labels);
  const nodes = inp.nodes.map((p): Pt => [(p[0] / inp.w) * box[2], (p[1] / inp.h) * box[3]]);
  const { stations: S, edges } = inp, n = nodes.length, m = edges.length, r = rng(seed);
  const bw = box[2] - box[0], bh = box[3] - box[1], lh = labels.length ? Math.max(...labels.map((l) => l.h)) : 16;
  const pitch = Math.max(lh * [1.5, 1.35, 1.7, 1.2, 1.9, 1.3, 1.6, 1.4, 1.8, 2.1, 1.25, 1.55, 1.45, 1.75][k], Math.min(bw, bh) / 26, Math.sqrt((bw * bh) / Math.max(1, n)) / 5.2);
  const gx = Math.max(3, Math.floor(bw / pitch)), gy = Math.max(3, Math.floor(bh / pitch)), px = bw / gx, X = new Float64Array(n), Y = new Float64Array(n);
  // One pitch for both axes keeps the diagonals at 45 degrees.
  const P = Math.min(px, bh / gy), ox = box[0] + (bw - P * gx) / 2, oy = box[1] + (bh - P * gy) / 2;
  const hx = nodes.map((p) => (p[0] - ox) / P), hy = nodes.map((p) => (p[1] - oy) / P);
  // Links that follow one another on a line want to run straight through.
  const follow = new Set<number>(); for (const l of lines) l.seq.forEach((e, i) => { const f = l.seq[i + 1] ?? (l.loop ? l.seq[0] : -1); if (f >= 0) { follow.add(e * 512 + f); follow.add(f * 512 + e); } });
  const inc: number[][] = nodes.map(() => []); edges.forEach((e, i) => { inc[e.a].push(i); inc[e.b].push(i); });
  const V = new Int8Array(m), taken = new Set<number>(), id = (x: number, y: number) => y * 1000 + x;
  const cl = (v: number, a: number) => Math.max(0, Math.min(a, v));
  for (let i = 0; i < n; i++) {
    let bx = cl(Math.round(hx[i]), gx), by = cl(Math.round(hy[i]), gy);
    for (let q = 0; taken.has(id(bx, by)) && q < 400; q++) { bx = cl(Math.round(hx[i] + (r() - 0.5) * (2 + q / 20)), gx); by = cl(Math.round(hy[i] + (r() - 0.5) * (2 + q / 20)), gy); }
    X[i] = bx; Y[i] = by; taken.add(id(bx, by));
  }
  const paths: Seg[][] = edges.map((e, i) => segs(route(X[e.a], Y[e.a], X[e.b], Y[e.b], V[i])));
  const wantLen = edges.map((e) => Math.hypot(hx[e.a] - hx[e.b], hy[e.a] - hy[e.b]));
  const near = 1.0;
  const outDir = (i: number, node: number) => { const p = paths[i]; const s = edges[i].a === node ? p[0] : p[p.length - 1]; return edges[i].a === node ? oct(s[2] - s[0], s[3] - s[1]) : oct(s[0] - s[2], s[1] - s[3]); };
  const pairCost = (i: number, j: number) => {
    const a = edges[i], b = edges[j]; let c = 0;
    const sh = a.a === b.a || a.a === b.b ? a.a : a.b === b.a || a.b === b.b ? a.b : -1;
    if (sh >= 0) {
      let d = Math.abs(outDir(i, sh) - outDir(j, sh)); d = Math.min(d, 8 - d);
      c += d === 0 ? 70 : d === 1 ? 7 : d === 2 ? 1.2 : 0;
      if (follow.has(i * 512 + j)) c += d === 4 ? 0 : d === 3 ? 0.8 : d === 2 ? 2.4 : 3;
      const pa = paths[i], pb = paths[j];
      for (const s of pa) for (const t of pb) {
        const touchA = ptSeg(X[sh], Y[sh], s) < 0.01, touchB = ptSeg(X[sh], Y[sh], t) < 0.01;
        if (touchA && touchB) continue;
        const q = segDist(s, t); if (q < near * 0.7) c += q < 0.01 ? 60 : (near * 0.7 - q) * 14;
      }
      const o1 = a.a === sh ? a.b : a.a, o2 = b.a === sh ? b.b : b.a; if (o1 === o2) c += 2;
    } else for (const s of paths[i]) for (const t of paths[j]) {
      if (Math.min(s[0], s[2]) - near > Math.max(t[0], t[2]) || Math.min(t[0], t[2]) - near > Math.max(s[0], s[2]) || Math.min(s[1], s[3]) - near > Math.max(t[1], t[3]) || Math.min(t[1], t[3]) - near > Math.max(s[1], s[3])) continue;
      const q = segDist(s, t); if (q < near) c += q < 0.01 ? 90 : (near - q) * 22;
    }
    return c;
  };
  const edgeCost = (i: number) => {
    const e = edges[i], p = paths[i], dx = X[e.b] - X[e.a], dy = Y[e.b] - Y[e.a], L = Math.hypot(dx, dy) || 0.01;
    let c = (p.length - 1) * 1.1;
    const ux = hx[e.b] - hx[e.a], uy = hy[e.b] - hy[e.a], cs = (dx * ux + dy * uy) / (L * (Math.hypot(ux, uy) || 1));
    c += (1 - cs) * 26; if (L < 2.3) c += (2.3 - L) * 9; c += Math.abs(Math.log(L / wantLen[i])) * 1.6;
    for (const s of p) { const q = Math.hypot(s[2] - s[0], s[3] - s[1]); if (q < 0.9) c += 2.5; }
    return c;
  };
  const nodeEdge = (v: number, i: number) => { const e = edges[i]; if (e.a === v || e.b === v) return 0; let q = 9; for (const s of paths[i]) q = Math.min(q, ptSeg(X[v], Y[v], s)); return q < 1.35 ? (1.35 - q) * 24 : 0; };
  const nodeCost = (v: number) => {
    const dx = X[v] - hx[v], dy = Y[v] - hy[v]; let c = (dx * dx + dy * dy) * 0.16;
    for (let o = 0; o < n; o++) if (o !== v) { const ax = Math.abs(X[o] - X[v]), ay = Math.abs(Y[o] - Y[v]); if (ax < 1 && ay < 1) c += 300; else if (ay < 1 && ax < 3 && o < S && v < S) c += 3 - ax; }
    return c;
  };
  const mark = new Uint8Array(m);
  const local = (v: number, set: number[]) => {
    let c = v >= 0 ? nodeCost(v) : 0;
    for (const i of set) mark[i] = 1;
    for (let q = 0; q < set.length; q++) {
      const i = set[q]; c += edgeCost(i);
      for (let j = 0; j < m; j++) if (j !== i && (!mark[j] || j > i)) c += pairCost(i, j);
      for (let o = 0; o < n; o++) if (o !== v) c += nodeEdge(o, i);
    }
    if (v >= 0) for (let j = 0; j < m; j++) if (!mark[j]) c += nodeEdge(v, j);
    for (const i of set) mark[i] = 0;
    return c;
  };
  const draw = (i: number) => { const e = edges[i]; paths[i] = segs(route(X[e.a], Y[e.a], X[e.b], Y[e.b], V[i])); };
  const iters = Math.min(9000, 1500 + n * 380);
  for (let it = 0; it < iters; it++) {
    const T = 9 * (1 - it / iters) ** 2.2 + 0.02;
    if (r() < 0.32 && m) {
      const i = Math.floor(r() * m), was = V[i], old = paths[i], c0 = local(-1, [i]);
      V[i] = r() < 0.8 ? (was ^ 1) & 1 : Math.floor(r() * 4); draw(i);
      const c1 = local(-1, [i]); if (c1 > c0 && r() >= Math.exp((c0 - c1) / T)) { V[i] = was; paths[i] = old; }
    } else {
      const v = Math.floor(r() * n), x0 = X[v], y0 = Y[v], far = it < iters * 0.4 && r() < 0.3 ? 3 : 1;
      const x1 = cl(x0 + Math.round((r() * 2 - 1) * far * 1.49), gx), y1 = cl(y0 + Math.round((r() * 2 - 1) * far * 1.49), gy);
      if (x1 === x0 && y1 === y0) continue;
      const set = inc[v], c0 = local(v, set), old = set.map((i) => paths[i]);
      X[v] = x1; Y[v] = y1; for (const i of set) draw(i);
      const c1 = local(v, set); if (c1 > c0 && r() >= Math.exp((c0 - c1) / T)) { X[v] = x0; Y[v] = y0; set.forEach((i, q) => { paths[i] = old[q]; }); }
    }
  }
  // Greedy finish.
  for (let pass = 0; pass < 3; pass++) for (let v = 0; v < n; v++) {
    const set = inc[v]; let b = local(v, set), bx = X[v], by = Y[v];
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { X[v] = cl(bx + x, gx); Y[v] = cl(by + y, gy); set.forEach(draw); const c = local(v, set); if (c < b - 1e-6) { b = c; bx = X[v]; by = Y[v]; } }
    X[v] = bx; Y[v] = by; set.forEach(draw);
    for (const i of set) { let bv = V[i], bc = local(-1, [i]); for (let q = 0; q < 4; q++) { V[i] = q; draw(i); const c = local(-1, [i]); if (c < bc - 1e-6) { bc = c; bv = q; } } V[i] = bv; draw(i); }
  }
  return { x: Array.from(X), y: Array.from(Y), bend: Array.from(V), lines };
}

/** Put the layout on a sheet: scale it evenly, let lines that share track run side by side, then place stops and names. */
function fitSheet(inp: MetroIn, L: Layout, sheet: Sheet, k: number): Metro {
  const { edges, stations: S } = inp, { x: X, y: Y, bend: V, lines } = L, m = edges.length, n = X.length, { stroke } = sheet; let box = sheet.box;
  const bw = box[2] - box[0]; let bh = box[3] - box[1]; const lh = Math.max(12, ...sheet.labels.map((l) => l.h));
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), lw = Math.max(0, ...sheet.labels.map((l) => Math.min(l.w, bw * 0.24)));
  const Q = Math.min((bw - lw * 1.5) / Math.max(1, x1 - x0), (bh - lh * 3) / Math.max(1, y1 - y0), Math.min(bw, bh) / 3.2);
  if (sheet.cut) { bh = Math.max(sheet.cut, Math.min(bh, (y1 - y0) * Q + lh * 4)); box = [box[0], box[1], box[2], box[1] + bh]; }
  const abs = (x: number, y: number): Pt => [box[0] + bw / 2 + (x - (x0 + x1) / 2) * Q, box[1] + bh / 2 + (y - (y0 + y1) / 2) * Q];
  const nodes = X.map((_, i) => abs(X[i], Y[i])), paths = edges.map((e, i) => route(X[e.a], Y[e.a], X[e.b], Y[e.b], V[i]).map((p) => abs(p[0], p[1])));

  // The longest line on a link keeps to the middle; the others ride beside it.
  const users: number[][] = edges.map(() => []); lines.forEach((l, i) => { for (const e of l.seq) users[e].push(i); });
  const owner = users.map((u) => u[0] ?? 0), gap = stroke * 1.12;
  const along = (e: number, from: number) => (edges[e].a === from ? paths[e] : paths[e].slice().reverse());
  const unit = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const touch: { line: number; off: Pt; dir: Pt }[][] = nodes.map(() => []);
  const courses = lines.map((l, li) => {
    const seq = l.seq, at = nodesOf(l, edges), off = seq.map((e) => Math.max(0, users[e].indexOf(li)));
    // Which side: the one it comes from or leaves to, so that it never has to cross.
    const side = seq.map(() => 0);
    for (let i = 0; i < seq.length; i++) {
      if (!off[i] || side[i]) continue; let j = i; while (j + 1 < seq.length && off[j + 1]) j++;
      let v = 0;
      if (i > 0) { const a = along(seq[i - 1], at[i - 1]), b = along(seq[i], at[i]), d = unit(b[0], b[1]), f = unit(a[a.length - 1], a[a.length - 2]); v += (d[0] * f[1] - d[1] * f[0]) * (at[i] >= S ? 2 : 1); }
      if (j + 1 < seq.length) { const a = along(seq[j], at[j]), b = along(seq[j + 1], at[j + 1]), d = unit(a[a.length - 2], a[a.length - 1]), f = unit(b[0], b[1]); v += (d[0] * f[1] - d[1] * f[0]) * (at[j + 1] >= S ? 2 : 1); }
      const g = v < 0 ? -1 : 1; for (let q = i; q <= j; q++) side[q] = g; i = j;
    }
    type Leg = { a: Pt; b: Pt; d: Pt; o: number; stop: boolean }; const legs: Leg[] = [];
    seq.forEach((e, i) => {
      const p = along(e, at[i]), o = side[i] * off[i] * gap;
      for (let q = 1; q < p.length; q++) legs.push({ a: p[q - 1], b: p[q], d: unit(p[q - 1], p[q]), o, stop: q === p.length - 1 && at[i + 1] < S });
      const first = unit(p[0], p[1]), last = unit(p[p.length - 1], p[p.length - 2]);
      if (at[i] < S) touch[at[i]].push({ line: li, off: [-first[1] * o, first[0] * o], dir: first });
      if (at[i + 1] < S) touch[at[i + 1]].push({ line: li, off: [last[1] * o, -last[0] * o], dir: last });
    });
    const shift = (g: Leg, p: Pt): Pt => [p[0] - g.d[1] * g.o, p[1] + g.d[0] * g.o], path: Pt[] = [shift(legs[0], legs[0].a)], base: Pt[] = [legs[0].a], sharp = [true];
    for (let i = 0; i < legs.length; i++) {
      const g = legs[i], h = legs[i + 1] ?? null;
      if (!h) { path.push(shift(g, g.b)); base.push(g.b); sharp.push(true); break; }
      const cr = g.d[0] * h.d[1] - g.d[1] * h.d[0], p = shift(g, g.b), q = shift(h, h.a);
      if (Math.abs(cr) > 0.05) { const t = ((q[0] - p[0]) * h.d[1] - (q[1] - p[1]) * h.d[0]) / cr; path.push([p[0] + g.d[0] * t, p[1] + g.d[1] * t]); base.push(g.b); sharp.push(g.stop); }
      else if (Math.abs(g.o - h.o) < 0.01) { path.push(p); base.push(g.b); sharp.push(g.stop); }
      else { const w = Math.abs(g.o - h.o) / 2; path.push([p[0] - g.d[0] * w, p[1] - g.d[1] * w], [q[0] + h.d[0] * w, q[1] + h.d[1] * w]); base.push([g.b[0] - g.d[0] * w, g.b[1] - g.d[1] * w], [g.b[0] + h.d[0] * w, g.b[1] + h.d[1] * w]); sharp.push(true, true); }
    }
    return { line: li, path, base, sharp, shared: off.some(Boolean) };
  });

  let crossings = 0, angles = 0;
  const outDir = (i: number, node: number) => { const p = along(i, node); return oct(p[1][0] - p[0][0], p[1][1] - p[0][1]); };
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const a = edges[i], b = edges[j], sh = a.a === b.a || a.a === b.b ? a.a : a.b === b.a || a.b === b.b ? a.b : -1; if (sh >= 0) { if (outDir(i, sh) === outDir(j, sh)) angles++; } else for (const s of segs(paths[i])) for (const t of segs(paths[j])) if (segDist(s, t) < 0.05) crossings++; }

  const z = Math.max(sheet.least, [1, 1, 1, 0.94, 0.94, 0.9, 0.9, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85][k]), sized = sheet.labels.map((l) => ({ w: l.w * z, h: l.h * z, w2: l.w2 * z, h2: l.h2 * z }));
  const lab = placeLabels(nodes, S, courses.map((c) => c.path), { labels: sized, stroke, box, seed: inp.seed }, stroke * 0.75);

  // Stops. Ticks stand square to one arm of the line, on the side of the name.
  const stops: Stop[] = nodes.slice(0, S).map((p, i) => {
    const t = touch[i], on = new Set(t.map((q) => q.line)), lab1 = DIRS[lab.labels[i].dir], first = t[0] ?? { line: 0, off: [0, 0] as Pt, dir: [1, 0] as Pt };
    if (on.size > 1) { let a = first.off, b = first.off, far = -1; for (const q of t) for (const r of t) { const d = Math.hypot(q.off[0] - r.off[0], q.off[1] - r.off[1]); if (d > far) { far = d; a = q.off; b = r.off; } } return { at: [p[0] + a[0], p[1] + a[1]], to: [p[0] + b[0], p[1] + b[1]], kind: 'change', dir: [0, 0], line: first.line }; }
    const at: Pt = [p[0] + first.off[0], p[1] + first.off[1]], all = t.flatMap((q): Pt[] => [[-q.dir[1], q.dir[0]], [q.dir[1], -q.dir[0]]]), to = (d: Pt) => d[0] * lab1[0] + d[1] * lab1[1];
    // Clear of both arms if it can be; but above all on the side of the name, even inside a corner.
    const clear = (most: number) => all.filter((d) => to(d) > 0.1 && t.every((q) => d[0] * q.dir[0] + d[1] * q.dir[1] < most)), cand = clear(0.5).length ? clear(0.5) : clear(0.8).length ? clear(0.8) : all.filter((d) => t.every((q) => d[0] * q.dir[0] + d[1] * q.dir[1] < 0.5));
    const dir = cand.reduce((x, d) => (to(d) > to(x) + 1e-6 ? d : x), cand[0] ?? [0, -1]);
    return { at, to: at, kind: t.length === 1 ? 'end' : 'tick', dir, line: first.line };
  });

  // Line names sit on the line itself, where nothing else is.
  const tags: Tag[] = []; let missing = 0;
  courses.forEach((c, li) => {
   let best: Tag | null = null;
   for (const size of [1, 0.86, 0.74]) {
    if (best) break; let bc = 90; const w = (sheet.tag.w[li] ?? 60) * size, h = sheet.tag.h * size, air = size === 1 ? 7 : 3;
    for (const s of segs(c.path)) {
      const len = Math.hypot(s[2] - s[0], s[3] - s[1]), flat = Math.abs(s[3] - s[1]) < 0.01, tall = Math.abs(s[2] - s[0]) < 0.01, N = Math.max(1, Math.floor(len / 14));
      for (let q = 0; q <= N; q++) {
        const f = N ? 0.1 + (0.8 * q) / N : 0.5, cx = s[0] + (s[2] - s[0]) * f, cy = s[1] + (s[3] - s[1]) * f, r: Rect = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], g: Rect = [r[0] - air, r[1] - air * 0.7, r[2] + air, r[3] + air * 0.7];
        let v = (flat ? (len > w * 1.35 ? 0 : 12) : tall ? 7 : 10) + Math.abs(f - 0.5) * 6 - Math.min(len, 300) / 60;
        for (const l of lab.labels) if (hit(g, [l.x, l.y, l.x + l.w, l.y + l.h]) > 0) v += 100;
        for (const p of stops) if (hit(g, [Math.min(p.at[0], p.to[0]) - stroke * 1.5, Math.min(p.at[1], p.to[1]) - stroke * 1.5, Math.max(p.at[0], p.to[0]) + stroke * 1.5, Math.max(p.at[1], p.to[1]) + stroke * 1.5]) > 0) v += 100;
        for (const t of tags) if (hit(g, [t.x, t.y, t.x + t.w, t.y + t.h]) > 0) v += 100;
        for (const o of courses) for (const u of segs(o.path)) if (u.join() !== s.join() && rectSeg(g, u)) v += o === c ? 24 : 100;
        if (r[0] < box[0] || r[1] < box[1] || r[2] > box[2] || r[3] > box[3]) v += 100;
        if (v < bc) { bc = v; best = { x: r[0], y: r[1], w, h, line: li }; }
      }
    }
   }
   if (best) tags.push(best); else missing++;
  });
  void n;
  return { nodes, paths, owner, courses, lineCount: lines.length, stops, labels: lab.labels, labelScale: z, tags, stroke, box, faults: { crossings, angles, overlaps: lab.overlaps, tags: missing } };
}

type Rect = [number, number, number, number];
const hit = (a: Rect, b: Rect) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
function rectSeg(q: Rect, s: Seg): boolean {
  let t0 = 0, t1 = 1; const d = [s[2] - s[0], s[3] - s[1]];
  for (let k = 0; k < 2; k++) {
    const lo = q[k], hi = q[k + 2], p = s[k];
    if (Math.abs(d[k]) < 1e-9) { if (p < lo || p > hi) return false; } else { let a = (lo - p) / d[k], b = (hi - p) / d[k]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; }
  }
  return true;
}

/** Also used on the living dish, where the paths are the tubes themselves. */
export function placeLabels(nodes: Pt[], stations: number, paths: Pt[][], inp: { labels: Size[]; stroke: number; box: [number, number, number, number]; seed: number; blocks?: [number, number, number, number][] /* areas where no name may go */; soft?: Pt[][] /* better kept clear, but not at any price */ }, gap = 0): { labels: Label[]; overlaps: number } {
  const sf: Seg[] = (inp.soft ?? []).flatMap(segs), sg: Seg[] = paths.flatMap(segs), off = inp.stroke * 0.5 + 9 + gap, b = inp.box;
  type C = Label & { rect: Rect; base: number };
  const cand: C[][] = [];
  for (let i = 0; i < stations; i++) {
    const L = inp.labels[i], list: C[] = [];
    for (const lines of [1, 2] as const) {
      if (lines === 2 && L.w2 >= L.w) continue;
      const w = lines === 1 ? L.w : L.w2, h = lines === 1 ? L.h : L.h2;
      for (const reach of [1, 1.45, 1.9]) DIRS.forEach((d, k) => {
        const o = off * reach, x = nodes[i][0] + d[0] * o + (d[0] > 0.1 ? 0 : d[0] < -0.1 ? -w : -w / 2), y = nodes[i][1] + d[1] * o + (Math.abs(d[1]) < 0.1 ? -h / 2 : d[1] > 0 ? (d[0] ? -h * 0.2 : 0) : (d[0] ? -h * 0.8 : -h));
        const rect: Rect = [x, y, x + w, y + h], m = inp.stroke * 0.5 + 2.5, grown: Rect = [x - m, y - m * 0.6, x + w + m, y + h + m * 0.6];
        let base = [0, 0.6, 1, 1, 1.5, 1.5, 2, 2][k] + (lines === 2 ? 1.6 : 0) + (reach > 1 ? (reach > 1.5 ? 6 : 3) : 0);
        let over = false, near = false; for (const s of sg) if (rectSeg(grown, s)) { near = true; if (rectSeg(rect, s)) { over = true; base += 3; } }
        base += over ? 130 : near ? 45 : 0;
        for (let j = 0; j < stations; j++) if (j !== i) base += hit(grown, [nodes[j][0] - off * 0.8, nodes[j][1] - off * 0.8, nodes[j][0] + off * 0.8, nodes[j][1] + off * 0.8]) > 0 ? 60 : 0;
        for (const s of sf) if (rectSeg(rect, s)) base += 13;
        for (const k of inp.blocks ?? []) if (hit(rect, k) > 0) base += 600;
        const out = Math.max(0, b[0] - x) + Math.max(0, x + w - b[2]) + Math.max(0, b[1] - y) + Math.max(0, y + h - b[3]);
        if (out > 0) base += 700 + out * 6;
        list.push({ x, y, w, h, lines, dir: k, rect, base });
      });
    }
    cand.push(list);
  }
  const r = rng(inp.seed + 5), pick = cand.map((c) => c.reduce((m, q, i) => (q.base < c[m].base ? i : m), 0));
  const grow = (q: Rect): Rect => [q[0] - 13, q[1] - 3, q[2] + 13, q[3] + 3];
  const cost = (i: number, k: number) => { let c = cand[i][k].base; const q = grow(cand[i][k].rect); for (let j = 0; j < stations; j++) if (j !== i && hit(q, cand[j][pick[j]].rect) > 0) c += 420; return c; };
  let bestPick = pick.slice(), bestC = Infinity;
  for (let t = 0; t < 40; t++) {
    if (t) for (let i = 0; i < stations; i++) if (r() < 0.35) pick[i] = Math.floor(r() * cand[i].length);
    for (let pass = 0; pass < 6; pass++) { let ch = false; for (let i = 0; i < stations; i++) { let b0 = cost(i, pick[i]), bk = pick[i]; for (let q = 0; q < cand[i].length; q++) { const c = cost(i, q); if (c < b0) { b0 = c; bk = q; } } if (bk !== pick[i]) { pick[i] = bk; ch = true; } } if (!ch) break; }
    let tot = 0; for (let i = 0; i < stations; i++) tot += cost(i, pick[i]);
    if (tot < bestC) { bestC = tot; bestPick = pick.slice(); }
    if (bestC < 6 * stations && t > 6) break;
  }
  for (let i = 0; i < stations; i++) pick[i] = bestPick[i];
  let overlaps = 0; for (let i = 0; i < stations; i++) if (cost(i, pick[i]) > 40) overlaps++;
  return { labels: cand.map((c, i) => { const { x, y, w, h, lines, dir } = c[pick[i]]; return { x, y, w, h, lines, dir }; }), overlaps };
}
