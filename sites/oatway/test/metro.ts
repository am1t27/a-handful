// Lines must be rideable and names must be clear, on the dish and on the poster, from one layout.
import { figures, planNetwork } from '../src/model/network.ts';
import { solveMetro, type Sheet } from '../src/model/metro.ts';
import { nodesOf } from '../src/model/lines.ts';
import { NAMES, PRESETS } from '../src/content.ts';
import { layout } from './layouts.ts';
import type { Pt } from '../src/model/util.ts';
import { writeFileSync } from 'node:fs';
const from = Number(process.argv[2] ?? 0), N = Number(process.argv[3] ?? 50), svg = process.argv[4];
const C = ['#d3202b', '#0a56b8', '#0d8a4f', '#7a3fa5', '#0b8c99', '#c2417d'], WIDE: Pt = [1533, 652], TALL: Pt = [872, 1147];
const cases = Array.from({ length: N }, (_, i) => { const l = layout(from + i), [w, h] = l.w > l.h ? WIDE : TALL; return { ...l, w, h, pts: l.pts.map((p): Pt => [(p[0] / l.w) * w, (p[1] / l.h) * h]), names: NAMES, lamps: [] as { x: number; y: number; r: number }[] }; });
if (from === 0) for (const p of PRESETS) for (const [w, h] of [WIDE, TALL]) { const t = w < h; cases.unshift({ kind: p.id, w, h, pts: p.stations.slice(0, t ? 12 : 16).map((s) => [s.p[0] * w, s.p[1] * h] as Pt), names: p.stations.map((s) => s.name), lamps: ((t && p.lightTall) || p.light).map((l) => ({ x: l.x * w, y: l.y * h, r: l.r * Math.min(w, h) })) }); }
let bad = 0, T = 0, mx = 0, out = '', solo = 0, renamed = 0, kept = 0, renameBad = 0, noTag = 0, small = 0; const why: string[] = [], counts: Record<number, number> = {};
cases.forEach((c, i) => {
  const wide = c.w > c.h, net = planNetwork(c.pts, c.w, c.h, 3, c.lamps), names = c.names.slice(0, c.pts.length);
  const sheet = (w: number, h: number, fs: number, stroke: number, least: number): Sheet => { const cw = (s: string) => s.length * fs * 0.53; return { box: [30, 30, w - 30, h - 30], stroke, least, tag: { h: fs * 1.35, w: [70, 76, 68, 80, 74, 70].map((v) => (v * fs) / 16) }, labels: names.map((s) => { const p = s.split(' '); return { w: cw(s), h: fs * 1.16, w2: p.length > 1 ? Math.max(...p.map(cw)) : cw(s), h2: fs * 2.24 }; }) }; };
  const sheets = wide ? [sheet(1440, 600, 16, 10, 0.75), sheet(1240, 640, 20, 12, 0.85)] : [sheet(390, 480, 13, 7, 0.9), sheet(520, 610, 19, 10, 0.85)];
  const t = performance.now(), { layout: L, sheets: M } = solveMetro({ nodes: net.nodes, stations: net.stations, edges: net.edges, w: c.w, h: c.h, sheets, seed: 1 }), dt = performance.now() - t;
  T += dt; mx = Math.max(mx, dt); const n: string[] = [];
  // Renaming keeps the map if it can, and must never leave names on top of each other.
  if (c.pts.length <= 16 && (wide || c.pts.length <= 12)) {
    const long = names.map((s, q) => (q % 3 === 1 ? 'Porridge Interchange Up' : s)), re = sheets.map((s): Sheet => { const fs = s.labels[0].h / 1.16, cw = (x: string) => x.length * fs * 0.53; return { ...s, labels: long.map((x) => { const p = x === 'Porridge Interchange Up' ? ['Porridge', 'Interchange Up'] : x.split(' '); return { w: cw(x), h: fs * 1.16, w2: p.length > 1 ? Math.max(...p.map(cw)) : cw(x), h2: fs * 2.24 }; }) }; });
    const q = solveMetro({ nodes: net.nodes, stations: net.stations, edges: net.edges, w: c.w, h: c.h, sheets: re, seed: 1, keep: L }); renamed++; if (q.layout === L) kept++; if (q.sheets.some((m) => m.faults.overlaps)) { renameBad++; }
    if (L.lines.length > 6) n.push(`${L.lines.length} lines`);
  }
  // Every link carries a line; no line forks, repeats a station, or stops where there is no name.
  net.edges.forEach((_, e) => { if (!L.lines.some((l) => l.seq.includes(e))) n.push('bare link'); });
  for (const l of L.lines) { const at = nodesOf(l, net.edges), st = at.filter((x) => x < net.stations); if (at[0] >= net.stations || at.at(-1)! >= net.stations) n.push('ends nowhere'); if (new Set(st).size !== st.length - (l.loop ? 1 : 0)) n.push('repeats'); if (l.seq.length !== new Set(l.seq).size) n.push('doubles back'); if (st.length === 2 && L.lines.length > 1) { solo++; } }
  counts[L.lines.length] = (counts[L.lines.length] ?? 0) + 1;
  for (const m of M) { const f = m.faults; if (f.crossings || f.overlaps || f.angles) n.push(`x${f.crossings} o${f.overlaps} a${f.angles}`); noTag += f.tags; if (m.labelScale < 0.9) small++;
    if (!m.courses.every((q) => q.path.every((p, j) => !j || (() => { const dx = Math.abs(p[0] - q.path[j - 1][0]), dy = Math.abs(p[1] - q.path[j - 1][1]); return dx < 0.02 || dy < 0.02 || Math.abs(dx - dy) < 0.02; })()))) n.push('not octilinear');
    if (!m.stops.every((s) => s.kind === 'change' || [0, 45, 90].some((g) => Math.abs((Math.abs(Math.atan2(s.dir[1], s.dir[0]) * 180) / Math.PI) % 90 - (g % 90)) < 0.5))) n.push('tick angle'); }
  if (n.length) { bad++; why.push(`${from + i} ${c.kind} n${c.pts.length} ${wide ? 'wide' : 'tall'}: ${[...new Set(n)].join(', ')}`); }
  if (svg && i < 24) { const m = M[Number(process.argv[5] ?? 0)], s = sheets[Number(process.argv[5] ?? 0)], fs = s.labels[0].h / 1.16 * m.labelScale, X = (i % 4) * 2190, Yy = Math.floor(i / 4) * 1460;
    out += `<g transform="translate(${X},${Yy}) scale(${wide ? 1.5 : 1.75})"><rect width="${s.box[2] + 30}" height="${s.box[3] + 30}" fill="#fff"/>` + m.courses.slice().reverse().map((q) => `<path d="M${q.path.map((p) => p.join(' ')).join('L')}" fill="none" stroke-linejoin="round" stroke="${C[q.line]}" stroke-width="${s.stroke}"/>`).join('') + m.stops.map((p) => p.kind === 'change' ? `<path d="M${p.at}L${p.to[0] + 0.01} ${p.to[1]}" stroke="#000" stroke-width="${s.stroke * 2.1}" stroke-linecap="round"/><path d="M${p.at}L${p.to[0] + 0.01} ${p.to[1]}" stroke="#fff" stroke-width="${s.stroke * 1.35}" stroke-linecap="round"/>` : `<path d="M${p.at[0] - (p.kind === 'end' ? p.dir[0] * s.stroke * 1.3 : 0)} ${p.at[1] - (p.kind === 'end' ? p.dir[1] * s.stroke * 1.3 : 0)}l${p.dir[0] * s.stroke * (p.kind === 'end' ? 2.6 : 1.5)} ${p.dir[1] * s.stroke * (p.kind === 'end' ? 2.6 : 1.5)}" stroke="${C[p.line]}" stroke-width="${s.stroke * 0.8}"/>`).join('') + m.tags.map((q) => `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${C[q.line]}"/><text x="${q.x + q.w / 2}" y="${q.y + q.h * 0.74}" text-anchor="middle" fill="#fff" font-family="Helvetica" font-weight="700" font-size="${fs * 0.86}">${['Bran', 'Groat', 'Husk', 'Kernel', 'Chaff', 'Sixth'][q.line]} line</text>`).join('') + m.labels.map((l, j) => (l.lines === 1 ? [names[j]] : names[j].split(' ')).map((q, z) => `<text x="${l.x}" y="${l.y + fs * (0.9 + z * 1.1)}" font-family="Helvetica" font-size="${fs}">${q}</text>`).join('')).join('') + `<text x="10" y="20" font-size="16" fill="#999">${from + i} ${c.kind}</text></g>`; }
});
console.log(JSON.stringify({ from, bad, of: cases.length, avgMs: Math.round(T / cases.length), maxMs: Math.round(mx), lineCounts: counts, singleLinkLines: solo, missingLineNames: noTag, smallNames: small, renamed, kept, renameBad }), why.join('; '));
if (svg) writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8760 8760" width="2600" height="2600"><rect width="8760" height="8760" fill="#ddd"/>${out}</svg>`);
void figures;
