// Which trains run where. A network is cut into lines a passenger could ride: each is one continuous run
// between two stations, or one clean loop. No line splits, and none ends at a junction without a name.
// Where a junction would strand a line, it shares the neighbouring track as far as the next station.
import { polyLength, type Pt } from './util.ts';

export type Line = {
  /** Links in the order they are travelled, starting from node `from`. */
  seq: number[]; from: number; loop: boolean;
};
type E = { a: number; b: number; path: Pt[] };
type Run = { seq: number[]; ends: [number, number]; stations: Set<number>; edges: Set<number> };

export function assignLines(nodes: Pt[], S: number, edges: E[], most = 4): Line[] {
  const len = edges.map((e) => polyLength(e.path)), inc: number[][] = nodes.map(() => []);
  edges.forEach((e, i) => { inc[e.a].push(i); inc[e.b].push(i); });
  const other = (e: number, n: number) => (edges[e].a === n ? edges[e].b : edges[e].a);
  // Heading of a link as it leaves a node, taken a little way out.
  const head = (e: number, n: number) => { const p = edges[e].path, k = Math.min(p.length - 1, 4), q = edges[e].a === n ? p[k] : p[p.length - 1 - k], o = nodes[n]; return Math.atan2(q[1] - o[1], q[0] - o[0]); };
  /** 0 when two links run straight on through a node, pi when they double back. */
  const turn = (n: number, a: number, b: number) => { let d = Math.abs(head(a, n) - head(b, n)); d = Math.min(d, 2 * Math.PI - d); return Math.PI - d; };

  // 1. Station-to-station runs. Links between stations are runs already; junctions are crossed as straight as possible.
  const runs: Run[] = [], covered = new Set<number>();
  const add = (seq: number[], from: number, to: number) => { runs.push({ seq, ends: [from, to], stations: new Set([from, to]), edges: new Set(seq) }); for (const e of seq) covered.add(e); };
  edges.forEach((e, i) => { if (e.a < S && e.b < S) add([i], e.a, e.b); });
  const group = nodes.map((_, i) => i), find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  edges.forEach((e) => { if (e.a >= S && e.b >= S) group[find(e.a)] = find(e.b); });
  const comps = new Map<number, number[]>();
  edges.forEach((e, i) => { const j = e.a >= S ? e.a : e.b >= S ? e.b : -1; if (j >= 0) { const g = find(j); comps.set(g, [...(comps.get(g) ?? []), i]); } });
  for (const links of comps.values()) {
    const inComp = new Set(links), paths: { seq: number[]; from: number; to: number; bend: number }[] = [];
    const walk = (n: number, seq: number[], seen: Set<number>, bend: number, from: number) => {
      if (paths.length > 900) return;
      for (const e of inc[n]) {
        if (!inComp.has(e) || seq.includes(e)) continue;
        const m = other(e, n), t = seq.length ? turn(n, seq[seq.length - 1], e) : 0, b = bend + t * t;
        if (m < S) { if (m > from) paths.push({ seq: [...seq, e], from, to: m, bend: b }); continue; }
        if (seen.has(m)) continue;
        walk(m, [...seq, e], new Set(seen).add(m), b, from);
      }
    };
    for (const s of new Set(links.flatMap((e) => [edges[e].a, edges[e].b]).filter((n) => n < S))) walk(s, [], new Set([s]), 0, s);
    for (; ;) {
      let best = null as (typeof paths)[number] | null, bs = -1e9;
      for (const p of paths) {
        let fresh = 0, shared = 0; for (const e of p.seq) covered.has(e) ? (shared += len[e]) : (fresh += len[e] + 40);
        if (!fresh) continue; const v = fresh - 1.05 * shared - 75 * p.bend; if (v > bs) { bs = v; best = p; }
      }
      if (!best) break;
      add(best.seq, best.from, best.to);
    }
    for (const e of links) if (!covered.has(e)) add([e], edges[e].a, edges[e].b);
  }

  // 2. Join runs end to end into lines, straightest first.
  const lines = runs.slice();
  const lastAt = (r: Run, s: number) => (r.ends[0] === s ? r.seq[0] : r.seq[r.seq.length - 1]);
  const options = (sharp: number) => {
    const out: { p: Run; q: Run; s: number; c: number }[] = [];
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const p = lines[i], q = lines[j]; if (p.ends[0] === p.ends[1] || q.ends[0] === q.ends[1]) continue;
      if ([...q.edges].some((e) => p.edges.has(e))) continue;
      const both = [...p.stations].filter((s) => q.stations.has(s));
      for (const s of p.ends) {
        if (s >= S || (q.ends[0] !== s && q.ends[1] !== s)) continue;
        const po = p.ends[0] === s ? p.ends[1] : p.ends[0], qo = q.ends[0] === s ? q.ends[1] : q.ends[0], ring = po === qo;
        if (both.length > (ring ? 2 : 1)) continue;
        const t = turn(s, lastAt(p, s), lastAt(q, s)), size = p.stations.size + q.stations.size;
        if (t > sharp) continue;
        // Loops are welcome when round; a lone link is always glad to join something.
        out.push({ p, q, s, c: t + (ring ? (size > 5 ? 0.25 : 1.6) : 0) + Math.max(0, size - S * 0.62) * 0.22 - (p.seq.length === 1 || q.seq.length === 1 ? 0.35 : 0) });
      }
    }
    return out.sort((a, b) => a.c - b.c);
  };
  const join = (o: { p: Run; q: Run; s: number }) => {
    const { p, q, s } = o, a = p.ends[1] === s ? p.seq : p.seq.slice().reverse(), b = q.ends[0] === s ? q.seq : q.seq.slice().reverse();
    const r: Run = { seq: [...a, ...b], ends: [p.ends[1] === s ? p.ends[0] : p.ends[1], q.ends[0] === s ? q.ends[1] : q.ends[0]], stations: new Set([...p.stations, ...q.stations]), edges: new Set([...p.edges, ...q.edges]) };
    lines.splice(lines.indexOf(p), 1); lines.splice(lines.indexOf(q), 1); lines.push(r);
  };
  const goal = runs.length > 8 ? 3 : runs.length > 3 ? 2 : 1;
  for (; lines.length > goal;) { const o = options(1.7)[0]; if (!o || o.c > 1.5) break; join(o); }
  for (; lines.length > 1;) { const o = options(2.7).filter((x) => lines.length > most || linksOf(x.p) === 1 || linksOf(x.q) === 1)[0]; if (!o) break; join(o); }

  // There are six names and six colours. A plan that wants more has to accept a few sharp corners.
  while (lines.length > 6) { const o = options(Math.PI + 0.01)[0]; if (!o) break; join(o); }

  // 3. A line of a single link that could not join runs on over a neighbour's track, one station or two.
  function linksOf(r: Run) { return r.stations.size - (r.ends[0] === r.ends[1] ? 0 : 1); }
  if (lines.length > 1) for (const l of lines) {
    for (let k = 0; k < 2 && linksOf(l) < 3; k++) {
      let best = null as { r: Run; s: number } | null, bt = 1.9;
      for (const s of l.ends) for (const r of runs) {
        if ((r.ends[0] !== s && r.ends[1] !== s) || r.ends[0] === r.ends[1]) continue; const to = r.ends[0] === s ? r.ends[1] : r.ends[0];
        if (l.stations.has(to) || r.seq.some((e) => l.edges.has(e))) continue; const t = turn(s, lastAt(l, s), lastAt(r, s)); if (t < bt) { bt = t; best = { r, s }; }
      }
      if (!best || (linksOf(l) > 1 && k > 0)) break;
      const { r, s } = best, seq = r.ends[0] === s ? r.seq : r.seq.slice().reverse(), to = r.ends[0] === s ? r.ends[1] : r.ends[0];
      if (l.ends[1] === s) { l.seq = [...l.seq, ...seq]; l.ends = [l.ends[0], to]; } else { l.seq = [...seq.slice().reverse(), ...l.seq]; l.ends = [to, l.ends[1]]; }
      l.stations.add(to); for (const e of seq) l.edges.add(e);
    }
  }
  // A line that only follows others at its end stops one station sooner.
  const usedBy = (e: number) => lines.reduce((n, l) => n + (l.edges.has(e) ? 1 : 0), 0);
  for (const l of lines) for (const end of [0, 1] as const) for (; linksOf(l) > 2 && l.ends[0] !== l.ends[1];) {
    const cut: number[] = [], seq = end ? l.seq.slice().reverse() : l.seq; let n = l.ends[end];
    for (const e of seq) { cut.push(e); n = other(e, n); if (n < S) break; }
    if (n >= S || !cut.every((e) => usedBy(e) > 1)) break;
    l.stations.delete(l.ends[end]); l.ends[end] = n; for (const e of cut) l.edges.delete(e); l.seq = l.seq.filter((e) => l.edges.has(e));
  }
  // Longest first, so the best known colours go to the main lines.
  const total = (r: Run) => r.seq.reduce((s, e) => s + len[e], 0);
  return lines.sort((a, b) => total(b) - total(a)).map((r) => ({ seq: r.seq, from: r.ends[0], loop: r.ends[0] === r.ends[1] }));
}

/** Nodes a line calls at or passes, in order. */
export function nodesOf(l: Line, edges: { a: number; b: number }[]) {
  const out = [l.from]; let n = l.from; for (const e of l.seq) { n = edges[e].a === n ? edges[e].b : edges[e].a; out.push(n); } return out;
}
