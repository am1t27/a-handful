import { between, canonical, canonKey, makePlan, search, teach, type Ask, type Plan } from './plan.ts';
import { solveMetro, type Layout, type Metro, type Sheet } from './metro.ts';
import type { Network } from './network.ts';
import type { Pt } from './util.ts';

export type Job =
  | { id: number; dish: string; kind: 'plan'; ask: Ask; mode: 'grow' | 'edit' | 'lamp' | 'still'; from: Pt | null; /** The plan on screen, which any change starts from. */ shown: number }
  | { id: number; dish: string; kind: 'map'; shown: number; sheets: Sheet[] }
  | { id: number; dish: string; kind: 'teach'; ask: Ask };
export type Reply =
  | { id: number; dish: string; kind: 'search'; veins: Float32Array }
  | { id: number; dish: string; kind: 'plan'; plan: Plan; swap: Float32Array | null }
  | { id: number; dish: string; kind: 'map'; sheets: Metro[] }
  | { id: number; dish: string; kind: 'none' }
  | { id: number; dish: string; kind: 'teach'; mesh: Float32Array; meshFlat: Float32Array; thin: Float32Array };

const recent = new Map<string, { id: number; plan: Plan; key: string }[]>();
// One set of oats and lamps has one plan and one map, wherever it is shown.
const plans = new Map<string, Network>(), maps = new Map<string, Layout>();
const keep = <T>(m: Map<string, T>, k: string, v: T) => { m.set(k, v); if (m.size > 60) m.delete(m.keys().next().value!); return v; };

// Every job gets an answer, even one that goes wrong: the page counts on it.
self.onmessage = (e: MessageEvent<Job>) => {
  try { work(e); } catch (err) { (self as unknown as Worker).postMessage({ id: e.data.id, dish: e.data.dish, kind: 'none' } satisfies Reply); throw err; }
};

const work = (e: MessageEvent<Job>) => {
  const j = e.data, post = (r: Reply, t: Transferable[] = []) => (self as unknown as Worker).postMessage(r, t);
  if (j.kind === 'teach') { const t = teach(j.ask); return post({ id: j.id, dish: j.dish, kind: 'teach', ...t }, [t.mesh.buffer, t.meshFlat.buffer, t.thin.buffer]); }
  const had = recent.get(j.dish) ?? [], now = had.find((p) => p.id === j.shown);
  if (j.kind === 'map') {
    if (!now) return post({ id: j.id, dish: j.dish, kind: 'none' });
    const net = now.plan.canon!, b = j.sheets[0].box, key = now.key + (b[2] - b[0] > b[3] - b[1] ? ' wide' : ' tall'), [w, h] = JSON.parse(now.key) as [number, number];
    // Solved for a dish of standard size and the poster, so that the window has no say in the map; then fitted to the real sheets.
    const base = { nodes: net.nodes, stations: net.stations, edges: net.edges, w, h, seed: 1 }, wide = b[2] - b[0] > b[3] - b[1], real = j.sheets[0], k = (wide ? 16 : 13) * 1.16 / (real.labels[0]?.h ?? 18.56), size = (l: Sheet['labels'][0]) => ({ w: l.w * k, h: l.h * k, w2: l.w2 * k, h2: l.h2 * k });
    const standard: Sheet = { box: wide ? [0, 0, 1380, 500] : [0, 0, 330, 470], labels: real.labels.map(size), stroke: wide ? 10 : 7, least: wide ? 0.75 : 0.9, tag: { h: real.tag.h * k, w: real.tag.w.map((v) => v * k) } };
    const first = maps.get(key) ?? solveMetro({ ...base, sheets: [standard, ...j.sheets.slice(1)] }).layout, { layout, sheets } = solveMetro({ ...base, sheets: j.sheets, keep: first });
    keep(maps, key, layout);
    return post({ id: j.id, dish: j.dish, kind: 'map', sheets });
  }
  const old = now?.plan, s = search(j.mode === 'grow' ? j.ask : { ...j.ask, secs: 0 });
  if (j.mode === 'grow') post({ id: j.id, dish: j.dish, kind: 'search', veins: s.veins }, [s.veins.buffer]);
  const key = canonKey(j.ask), canon = plans.get(key) ?? keep(plans, key, canonical(j.ask, j.mode === 'lamp' ? old?.canon : undefined));
  const plan = makePlan(j.ask, s.at, j.mode === 'grow' || j.mode === 'still' ? undefined : old, canon);
  recent.set(j.dish, [...had.filter((p) => p.id === j.shown), { id: j.id, plan, key }]);
  const swap = old && (j.mode === 'edit' || j.mode === 'lamp') ? between(old, plan, j.from) : null;
  post({ id: j.id, dish: j.dish, kind: 'plan', plan: { ...plan, canon: undefined }, swap }, swap ? [swap.buffer] : []);
};
