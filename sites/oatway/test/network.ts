import { planNetwork, figures, connected } from '../src/model/network.ts';
import { layout } from './layouts.ts';
const from = Number(process.argv[2] ?? 0), N = Number(process.argv[3] ?? 50); let bad = 0, T = 0, mx = 0; const costs: number[] = [];
for (let k = from; k < from + N; k++) {
  const { pts, w, h, kind } = layout(k), t = performance.now(), net = planNetwork(pts, w, h, 3), dt = performance.now() - t, f = figures(net);
  T += dt; mx = Math.max(mx, dt); costs.push(f.cost);
  const nan = net.edges.some((e) => e.path.some((p) => !isFinite(p[0] + p[1])));
  const loops = net.edges.length - net.nodes.length + 1, big = pts.length > 5;
  const ok = connected(net) && !nan && f.cost < (big ? 2.2 : 2.4) && (!big || kind === 'line' || (f.cost > 1.1 && loops > 0)) && net.nodes.length - net.stations <= Math.max(3, net.stations);
  if (!ok) bad++;
  if (!ok || k < 8) console.log(ok ? 'ok ' : 'BAD', k, kind, 'n', pts.length, 'cost', f.cost.toFixed(2), 'detour', f.detour.toFixed(2), 'links', f.links, 'spare', f.spare, 'loops', loops, 'junctions', net.nodes.length - net.stations, 'tries', net.tries, 'I0', net.I0.toFixed(2), dt.toFixed(0) + 'ms');
}
// Lamps: warm replans on the first few layouts.
for (let k = from; k < from + 8; k++) {
  const { pts, w, h } = layout(k), a = planNetwork(pts, w, h, 3), e = a.edges.reduce((x, y) => (y.path.length > x.path.length ? y : x)), m = e.path[e.path.length >> 1];
  const t = performance.now(), b = planNetwork(pts, w, h, 3, [{ x: m[0], y: m[1], r: 70 }], a), dt = performance.now() - t;
  // Track far from the lamp should stay where it was.
  const np = b.edges.flatMap((x) => x.path); let far = 0, moved = 0;
  for (const x of a.edges) for (const q of x.path) if (Math.hypot(q[0] - m[0], q[1] - m[1]) > 260) { far++; if (!np.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 14)) moved++; }
  const inside = b.edges.reduce((s, x) => s + x.path.filter((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) < 50).length, 0);
  if (!connected(b)) bad++;
  console.log('lamp', k, 'connected', connected(b), 'points still lit', inside, 'far track moved', far ? Math.round((100 * moved) / far) + '%' : 'n/a', 'cost', figures(a).cost.toFixed(2), figures(b).cost.toFixed(2), dt.toFixed(0) + 'ms');
}
costs.sort((a, b) => a - b);
console.log({ bad, from, avgMs: T / N, maxMs: mx, cost: [costs[0], costs[N >> 1], costs[N - 1]] });
