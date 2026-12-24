// Works out the two hero networks once, so the page opens with the mould already there.
// Run after changing HERO in src/content.ts:  node sites/oatway/scripts/hero-net.ts
import { writeFileSync } from 'node:fs';
import { HERO } from '../src/content.ts';
import { connected, figures, planNetwork } from '../src/model/network.ts';
import type { Pt } from '../src/model/util.ts';
const out: Record<string, unknown> = {};
for (const key of ['wide', 'tall'] as const) {
  const { frame: [W, H], top, bottom, stations } = HERO[key], s = Math.sqrt(W * H) / 1000, w = W / s, h = H / s;
  const net = planNetwork(stations.map(([, x, y]): Pt => [x * w, (top + (bottom - top) * y) * h]), w, h, 4, [], undefined, 0, true);
  if (!connected(net)) throw new Error(key + ' is not connected');
  // Stored as x across the frame and y between sign and foot, in ten-thousandths.
  const n = (p: Pt) => [Math.round((p[0] / w) * 1e4), Math.round(((p[1] / h - top) / (bottom - top)) * 1e4)];
  out[key] = { nodes: net.nodes.map(n), edges: net.edges.map((e) => ({ a: e.a, b: e.b, flow: +e.flow.toFixed(3), path: e.path.filter((_, i) => i % 2 === 0 || i === e.path.length - 1).flatMap(n) })) };
  console.log(key, figures(net));
}
writeFileSync(new URL('../src/hero-net.json', import.meta.url), JSON.stringify(out));
