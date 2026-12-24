import type { Frame, Oats, Veins } from '../gl/organism.ts';
import { fan, HALO, STRIDE, TUBE, type Fan } from '../model/explore.ts';
import { placeLabels, type Label, type Metro, type Sheet } from '../model/metro.ts';
import { distances, type Network } from '../model/network.ts';
import { alongMap, makePlan, type Ask, type Plan } from '../model/plan.ts';
import type { Reply } from '../model/worker.ts';
import { clamp, type Lamp, type Pt } from '../model/util.ts';
import { LINES } from '../content.ts';
import { drawFlat } from './flat.ts';
import { drawMap, measure, plates, splitName } from './mapdraw.ts';
import { freeze, seed, stage } from './stage.ts';

export type Station = { id: number; name: string; x: number; y: number };
export type DishOptions = {
  id: string; bold?: number; oat?: number; labels?: boolean; interactive?: boolean; disc?: boolean; shoots?: number; fanCount?: number; seed?: number; secs?: number;
  fans?: (w: number, h: number) => Fan[];
  /** Height in px of a black sign lying over the top of the dish. */
  sign?: () => number;
  inset?: () => [number, number, number, number];
  /** Areas in px that names must keep clear of, such as a panel over the dish. */
  avoid?: () => [number, number, number, number][];
  maxDpr?: number;
  /** Replaces the usual planning request, for the small teaching dishes. */
  shape?: Partial<Ask>;
  /** Plan in fixed proportions, so that the window does not change the railway. */
  fixed?: boolean;
  /** The other sheet the published map appears on. */
  poster?: (names: string[]) => Sheet;
  /** Has a published map of its own. */
  maps?: boolean;
  /** Part of the dish the plan is laid in, in px: x, y, width, height. */
  region?: () => [number, number, number, number];
  /** Lamps count, but are not drawn. */
  dark?: boolean;
  /** The network is known already, so the plan is put together on the spot instead of in a worker. */
  known?: (d: Dish) => Network;
};
type Mode = 'grow' | 'edit' | 'lamp' | 'still';

const ease = (x: number) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const smooth = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const COLORS = new Float32Array(18); LINES.forEach((l, i) => { for (let k = 0; k < 3; k++) COLORS[i * 3 + k] = parseInt(l.color.slice(1 + k * 2, 3 + k * 2), 16) / 255; });
/** Publishing, in seconds: a beat, everything straightens together, then colour, then stops and names. */
export const PUBLISH = 3.6;
const HOLD = 0.3;

export type Objection = { id: number; x: number; y: number };
/** Planning proportions for a wide, a square and a tall dish; all of the same area. */
const FRAMES: Pt[] = [[1533, 652], [1072, 933], [872, 1147]];
let lampIds = 0;
/** Half the width of a withdraw button: a mark with a mouse, a word by touch. */
const WORD = matchMedia('(hover: none)').matches ? 48 : 26;

export class Dish {
  readonly id: string; readonly el: HTMLElement; readonly o: DishOptions; private place0: [number, number, number, number] = [0, 0, 1, 1];
  readonly cv = document.createElement('canvas'); private c: CanvasRenderingContext2D; readonly layer = document.createElement('div');
  private fine = 1;
  W = 1; H = 1; s = 1; w = 1000; h = 1000; dpr = 1;
  stations: Station[] = []; private els = new Map<number, HTMLElement>(); terrain: Lamp[] = [];
  /** Lamps people have left on the gel, as fractions of the dish. */
  objections: Objection[] = []; private marks = new Map<number, HTMLButtonElement>(); plannedIn: Pt = [0, 0];
  plan: Plan | null = null; metro: Metro | null = null; poster: Metro | null = null; private living: Label[] = []; private order: number[] = [];
  private flood?: Veins; private body?: Veins; private swapV?: Veins; private oatV?: Oats; private oatData = new Float32Array(0);
  t = 99; swap = 1; private pulse = 0; fan = 1; pub = 0; target = 0; dry = 0; wet: [number, number, number] = [0, 0, 0]; dryBand: [number, number] = [0, 0];
  live: (Lamp & { held: boolean }) | null = null; private liveOn = 0; private liveMax = 1; private dark = 0; night = 0;
  visible = false; dirty = true; busy = false; hasMap = false; private planId = 0; private mapId = 0; private warp = 1;
  onobject: (() => void) | null = null; onwithdraw: ((id: number) => void) | null = null;
  onplan: ((p: Plan) => void) | null = null; onpublish: ((on: boolean) => void) | null = null; onmap: (() => void) | null = null; onsettle: (() => void) | null = null;
  tick: ((dt: number) => void) | null = null;
  /** Not armed: the search waits until the dish is in view. Manual: something else drives t and swap. */
  armed = true; manual = false; onlyFlood = false;
  private frame: Frame;

  constructor(el: HTMLElement, o: DishOptions) {
    this.el = el; this.o = o; this.id = o.id;
    this.c = this.cv.getContext('2d')!; this.cv.setAttribute('aria-hidden', 'true'); this.cv.className = 'dish-canvas'; this.layer.className = 'dish-layer';
    el.prepend(this.cv, this.layer);
    this.frame = { cssW: 1, cssH: 1, dpr: 1, scale: 1, worldW: 1, worldH: 1, t: 0, pulse: 0, flow: 0, fan: 1, pub: 0, flood: 0, flat: 0, paper: 0, relief: 1, mapR: 5, swap: 1, dry: 0, wet: this.wet, dark: 0, dose: 0, lamps: [], terrain: 0, fixed: 0, dryBand: this.dryBand, sign: null, dish: null, seed: o.seed ?? 1, oatDim: 0, colors: COLORS };
    this.resize(false);
    // Planning waits until the dish is about a screen away, or until the page has nothing better to do.
    if (!o.known) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); this.release(); } }, { rootMargin: '100% 0px' }); io.observe(el); }
    new IntersectionObserver((e) => { const v = e[e.length - 1].isIntersecting; if (v !== this.visible) { this.visible = v; if (v) { this.dirty = true; stage.wake(); } } }, { rootMargin: '10% 0px' }).observe(el);
    let timer = 0;
    new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w === this.W && Math.abs(h - this.H) < 1) return;
      // A known network is quick enough to put together before the next picture is shown.
      if (o.known && performance.now() - this.rebuilt > 90) { clearTimeout(timer); this.resize(true); this.draw(); this.rebuilt = performance.now(); return; }
      // The picture stretches with the dish at once, names included; the real answer follows when the size has settled.
      this.layer.style.transform = `scale(${w / this.W}, ${h / this.H})`; clearTimeout(timer); timer = window.setTimeout(() => this.resize(true), 120); }).observe(el);
    stage.dishes.push(this);
  }

  resize(replan: boolean) {
    this.W = Math.max(1, this.el.clientWidth); this.H = Math.max(1, this.el.clientHeight); this.fine = Math.min(stage.dpr, this.o.maxDpr ?? 2);
    // The wet surface is soft; beyond about three and a half million pixels more of them cannot be seen. Printed lines keep them all.
    this.dpr = Math.min(this.fine, Math.max(1, Math.sqrt(3.5e6 / (this.W * this.H))));
    this.s = Math.sqrt(this.W * this.H) / 1000; this.w = this.W / this.s; this.h = this.H / this.s;
    this.layer.style.transform = '';
    const g = this.o.region?.(); this.place0 = g ? [g[0] / this.s, g[1] / this.s, g[2] / this.s, g[3] / this.s] : [0, 0, this.w, this.h];
    this.dirty = true; // the canvas itself takes its size when it is next drawn, so it is never blank in between
    // A dish whose network is known beforehand may get other stations for another shape, so its owner sets them.
    if (replan && this.stations.length && !this.o.known) { this.request('still'); this.place(); }
    if (replan) this.onresize?.(); stage.wake();
  }

  at(s: { x: number; y: number }): Pt { const b = this.place0; return [b[0] + s.x * b[2], b[1] + s.y * b[3]]; }
  private free(): [number, number, number, number] { const i = this.o.inset?.() ?? [0, 0, 0, 0], sg = this.o.sign?.() ?? 0; return [16 + i[3], 14 + sg + i[0], this.W - 16 - i[1], this.H - 14 - i[2]]; }
  private lit(o: Objection): Lamp { const p = this.at(o); return { x: p[0], y: p[1], r: this.lampR }; }
  allLamps() { return [...this.terrain, ...this.objections.map((o) => this.lit(o))]; }
  private frameFor(): Pt { if (!this.o.fixed) return [this.w, this.h]; const a = Math.log(this.W / this.H); return FRAMES.reduce((x, f) => (Math.abs(Math.log(f[0] / f[1]) - a) < Math.abs(Math.log(x[0] / x[1]) - a) ? f : x)); }
  get planFrame() { return this.o.fixed && this.plannedIn[0] ? this.plannedIn : this.frameFor(); }
  /** Lamps given as fractions of the dish, radius as a fraction of the shorter side. */
  setTerrain(l: Lamp[]) { this.terrainF = l; const f = this.planFrame; this.terrain = l.map((q) => ({ x: this.at(q)[0], y: this.at(q)[1], r: q.r * Math.min(f[0], f[1]) })); }
  terrainF: Lamp[] = [];

  set(stations: Station[], mode: Mode, from: Pt | null = null) {
    this.stations = stations; if (mode !== 'still') this.unpublish();
    if (this.o.labels) {
      const keep = new Set(stations.map((s) => s.id));
      for (const [id, e] of this.els) if (!keep.has(id)) { e.remove(); this.els.delete(id); }
      for (const s of stations) {
        let e = this.els.get(s.id);
        if (!e) { e = document.createElement(this.o.interactive ? 'button' : 'div'); e.className = 'stn'; e.dataset.id = String(s.id); if (e instanceof HTMLButtonElement) e.type = 'button'; e.append(document.createElement('span')); this.els.set(s.id, e); }
        if (e.parentElement !== this.layer) this.layer.append(e); // moving a node would drop its focus
        const sp = e.firstElementChild!; if (sp.textContent !== s.name) sp.textContent = s.name;
      }
    }
    this.request(mode, from);
    this.place();
  }
  /** Oats without a planner, and veins that were worked out elsewhere. */
  show(stations: Station[]) { this.stations = stations; this.setOats(); this.dirty = true; }
  setSwap(data: Float32Array, flat: Float32Array) { this.handswap = data; this.handmade = flat; if (stage.organism) this.swapV = stage.organism.veins(data, this.swapV); this.dirty = true; stage.wake(); }
  private handswap: Float32Array | null = null;
  /** Put an oat down where nothing was planned: a tube sets out from the nearest one and finds it. */
  graft(p: Pt, now = false): boolean {
    const plan = this.plan; if (!plan || this.stations.some((s) => Math.hypot(this.at(s)[0] - p[0], this.at(s)[1] - p[1]) < 58)) return false;
    if (this.swap < 1 && !now) { if (this.waiting.length > 2) return false; this.waiting.push(p); return true; }
    let q: Pt = p, bd = 1e9; for (const e of plan.net.edges) for (const v of e.path) { const d = Math.hypot(v[0] - p[0], v[1] - p[1]); if (d < bd) { bd = d; q = v; } }
    const N = Math.max(6, Math.round(bd / 9)), nx = -(p[1] - q[1]) / (bd || 1), ny = (p[0] - q[0]) / (bd || 1), sway = 10 + bd * 0.05, turn = (this.stations.length % 2 ? 1 : -1), bold = this.o.bold ?? 1;
    const P = (i: number): Pt => { const u = i / N, w = turn * sway * Math.sin(u * Math.PI * 1.5) * (1 - u) * 1.4; return [q[0] + (p[0] - q[0]) * u + nx * w, q[1] + (p[1] - q[1]) * u + ny * w]; };
    const out: number[] = [], S = STRIDE; let s = 0;
    for (let k = 0; k < 4; k++) fan({ x: p[0], y: p[1], ang: k * 1.57 + p[0], reach: 36 * Math.sqrt(bold), spread: 0.4 }, 60 + k + (p[0] | 0), [], out, HALO, 5.4, -99);
    for (let i = 0; i < N; i++) { const a = P(i), b = P(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = (j: number) => bold * 5.4 * (1 - 0.3 * Math.exp(-((((N - j) * 9) / 20) ** 2))); out.push(...a, ...b, ...a, ...b, r(i), r(i + 1), s, s + l, -99, -99, 1e6, 1e6, TUBE, 0, i / N, (i + 1) / N); s += l; }
    const still = Float32Array.from(out), grow = still.slice(); for (let i = 0; i < grow.length; i += S) { grow[i + 17] = 24; if (grow[i + 16] !== TUBE) grow[i + 19] = 0.8; }
    const join = (x: Float32Array, y: Float32Array) => { const z = new Float32Array(x.length + y.length); z.set(x); z.set(y, x.length); return z; };
    const both = join(plan.body, grow); plan.body = join(plan.body, still);
    if (stage.organism) { this.swapV = stage.organism.veins(both, this.swapV); this.body = stage.organism.veins(plan.body, this.body); }
    this.stations = [...this.stations, { id: 900 + this.stations.length, name: '', x: (p[0] - this.place0[0]) / this.place0[2], y: (p[1] - this.place0[1]) / this.place0[3] }];
    this.setOats(); this.swap = now || stage.still || stage.flat ? 1 : 0; this.dirty = true; stage.wake(); return true;
  }
  private waiting: Pt[] = [];
  /** Veins made on the page rather than planned. */
  setBody(data: Float32Array) { this.handmade = data; if (stage.organism) this.body = stage.organism.veins(data, this.body); this.dirty = true; stage.wake(); }
  private handmade: Float32Array | null = null; private searchV: Float32Array | null = null; private lastDry = -1; private wasDamp = false;
  onresize: (() => void) | null = null;
  element(id: number) { return this.els.get(id); }

  /** Changing anything takes the published map down. Asking to publish while the planner is still busy does not count. */
  private unpublish() { if (this.target > 0) { this.target = 0; this.onpublish?.(false); } }
  /** One planning job at a time. Changes made meanwhile are folded into a single next job. */
  private inflight: { cont: boolean; mode: Mode; id: number } | null = null; private pending: { mode: Mode; from: Pt | null; cont: boolean } | null = null; private shown = 0;
  private near = false; private held: [Mode, Pt | null, boolean] | null = null;
  release() { if (this.near) return; this.near = true; const h = this.held; this.held = null; if (h) this.request(...h); }
  private request(mode: Mode, from: Pt | null = null, cont = false) {
    this.mapId = -1; // a map still being drawn is for the plan before this one
    if (mode === 'grow' && !cont) this.plannedIn = this.frameFor();
    if (this.terrainF.length) this.setTerrain(this.terrainF);
    this.mark();
    // A published map stays up while the window changes; anything else starts from the living dish.
    if (!(mode === 'still' && this.pub === 1 && this.metro)) { this.pub = 0; this.metro = null; }
    this.hasMap = false;
    this.setOats();
    if (!this.stations.length) { this.empty(); return; }
    if ((stage.still || stage.flat) && !this.onlyFlood) mode = mode === 'lamp' ? 'lamp' : 'still';
    this.busy = true;
    if (this.o.known) {
      this.plan = makePlan({ ...this.ask(), net: this.o.known(this), secs: 0 }, () => -99); this.busy = false;
      if (stage.organism) this.body = stage.organism.veins(this.plan.body, this.body);
      this.labelLiving(); this.dirty = true; stage.wake(); return;
    }
    if (!this.near) { this.held = [this.held?.[0] === 'grow' ? 'grow' : mode, from, cont]; this.busy = true; this.plan = null; if (mode === 'grow') { this.t = 0; this.swap = 1; } return; }
    // An oat put down while the first search is still running joins that search instead of starting over.
    if (mode === 'edit' && (this.inflight?.mode === 'grow' || (this.t < 3 && this.swap >= 1))) { mode = 'grow'; cont = true; }
    if (this.inflight) {
      const p = this.pending; this.pending = mode === 'grow' && !cont ? { mode, from, cont } : p?.mode === 'grow' ? p : { mode: mode === 'still' ? (p ?? this.inflight).mode : mode, from: from ?? p?.from ?? null, cont };
      this.dirty = true; stage.wake(); return;
    }
    this.inflight = { cont, mode, id: 0 };
    if (mode === 'grow' && !cont) { this.t = 0; this.swap = 1; if (stage.organism) { this.body && (this.body.count = 0); this.swapV && (this.swapV.count = 0); } this.plan = null; }
    this.planId = this.inflight.id = stage.ask({ dish: this.id, kind: 'plan', mode, from, shown: this.shown, ask: this.ask() });
    this.dirty = true; stage.wake();
  }
  /** Nothing on the gel: this needs no planner, and anything still on its way is no longer wanted. */
  private empty() {
    this.plan = null; this.poster = null; this.planId = -1; this.pending = this.inflight ? { mode: 'still', from: null, cont: false } : null; this.held = null; this.busy = false; this.t = 99; this.swap = 1; this.shown = 0; this.searchV = null;
    for (const v of [this.flood, this.body, this.swapV]) if (v) v.count = 0;
    this.unpublish(); this.dirty = true; stage.wake();
  }
  private ask(): Ask { const f = this.planFrame; return { pw: f[0], ph: f[1], box: this.o.region ? this.place0 : undefined, stations: this.stations.map((s) => this.at(s)), w: this.w, h: this.h, seed: this.o.seed ?? seed, lamps: this.allLamps(), secs: this.o.secs ?? 2.5, bold: this.o.bold, fans: this.o.fans?.(this.w, this.h), fanCount: this.o.fanCount, shoots: this.o.shoots, ...this.o.shape }; }

  receive(r: Reply) {
    const org = stage.organism;
    if (r.kind === 'search' && r.id === this.planId && (!this.pending || this.pending.cont)) { if (org) this.flood = org.veins(r.veins, this.flood); this.searchV = org ? null : r.veins; if (!this.inflight?.cont) this.t = 0; }
    if (r.kind === 'none') { if (r.id !== this.inflight?.id) return; const p = this.pending; this.inflight = null; this.pending = null; this.busy = false; if (p && this.stations.length) this.request(p.mode, p.from, p.cont); return; }
    if (r.kind === 'plan') {
      if (r.id !== this.inflight?.id) return;
      const p = this.pending; this.inflight = null; this.pending = null;
      if (p) { if (this.stations.length) this.request(p.mode, p.from, p.cont); return; }
      this.shown = r.id;
      const first = !this.plan; this.plan = r.plan; this.poster = null; this.busy = false;
      if (org) { this.body = org.veins(r.plan.body, this.body); if (r.swap && !stage.still && !first) { this.swapV = org.veins(r.swap, this.swapV); this.swap = 0; } }
      this.labelLiving();
      this.onplan?.(r.plan);
      this.askMap();
    }
    if (r.kind === 'map') {
      if (r.id !== this.mapId || !this.plan || r.sheets[0].stops.length !== this.stations.length) return;
      this.metro = r.sheets[0]; this.poster = r.sheets[1] ?? null; this.applyMap(); this.hasMap = true; this.place(); this.onmap?.(); }
    this.dirty = true;
  }

  private fontPx() { return this.W < 620 ? 13 : this.W > 1700 ? 19 : 16; }
  stroke() { return this.W < 620 ? 7 : this.W > 1700 ? 12 : 10; }
  private pad(): [number, number] { return this.W < 620 ? [6, 3] : [8, 4]; }
  private askMap() {
    if (!(this.o.interactive || this.o.maps) || !this.plan || this.plan.net.edges.length === 0) return;
    const b = this.free(), f = this.fontPx(), names = this.stations.map((s) => s.name), sheets: Sheet[] = [{ box: [b[0] + 14, b[1] + 14, b[2] - 14, b[3] - 14], labels: names.map((n) => measure(n, f)), stroke: this.stroke(), least: 11.5 / f, tag: plates(f) }];
    if (this.o.poster) sheets.push(this.o.poster(names));
    this.mapId = stage.ask({ dish: this.id, kind: 'map', shown: this.shown, sheets });
  }
  /** Same map, new sheet. */
  remap() { if (!this.busy) this.askMap(); }

  private applyMap() {
    const p = this.plan!, m = this.metro!, d = p.body, dep = distances(p.net, 0), far = Math.max(1, ...dep.filter(Number.isFinite));
    this.order = dep.map((v) => (Number.isFinite(v) ? v / far : 1));
    p.net.edges.forEach((e, i) => {
      const [first, n] = p.spans[i], q = alongMap(m.paths[i], n);
      for (let k = 0; k < n; k++) {
        const j = (first + k) * STRIDE; d[j + 4] = q[k][0] / this.s; d[j + 5] = q[k][1] / this.s; d[j + 6] = q[k + 1][0] / this.s; d[j + 7] = q[k + 1][1] / this.s;
        d[j + 17] = m.owner[i] % 6; d[j + 18] = this.order[e.a] + ((this.order[e.b] - this.order[e.a]) * k) / n; d[j + 19] = this.order[e.a] + ((this.order[e.b] - this.order[e.a]) * (k + 1)) / n;
      }
    });
    if (stage.organism) this.body = stage.organism.veins(d, this.body);
  }

  private labelLiving() {
    if (!this.o.labels || !this.plan) return;
    const f = this.fontPx(), [px, py] = this.pad(), net = this.plan.net, k = this.s, oat = (this.o.oat ?? 24) * k * 0.8;
    // Fans count as obstacles too, coarsely, so names do not sit on them when there is open gel.
    const fans = this.plan.fans.flatMap((q) => [-0.55, -0.2, 0.2, 0.55].map((t): Pt[] => [[q.x * k, q.y * k], [(q.x + Math.cos(q.ang + t) * q.reach * 0.85) * k, (q.y + Math.sin(q.ang + t) * q.reach * 0.85) * k]]));
    const lamps = this.o.dark ? [] : this.objections.map((o): [number, number, number, number] => { const q = this.markAt(o); return [q[0] - WORD, q[1] - 26, q[0] + WORD, q[1] + 26]; });
    const b = this.free();
    this.living = placeLabels(net.nodes.map((p): Pt => [p[0] * k, p[1] * k]), net.stations, [...net.edges.map((e) => e.path.filter((_, i) => i % 3 === 0 || i === e.path.length - 1).map((p): Pt => [p[0] * k, p[1] * k])), ], { soft: fans, blocks: [...(this.o.avoid?.() ?? []), ...lamps], labels: this.stations.map((s) => measure(s.name, f, 600, px, py)), stroke: 12 * k * (this.o.bold ?? 1), box: b, seed: 3 }, oat).labels;
    this.place();
  }

  /** Where a station is now, in px: its oat, its stop, or somewhere between. */
  private nodeAt(i: number): Pt { const a = this.at(this.stations[i]), m = this.metro, geo = clamp((this.pub * PUBLISH - HOLD) / 1.4, 0, 1), k = m ? ease(geo * 1.12 - (this.order[i] ?? 0) * 0.12) : 0; return [a[0] * this.s + (m ? (m.nodes[i][0] - a[0] * this.s) * k : 0), a[1] * this.s + (m ? (m.nodes[i][1] - a[1] * this.s) * k : 0)]; }
  /** Station buttons follow their oats, and then their stops. */
  private place() {
    if (!this.o.labels) return;
    const sec = this.pub * PUBLISH, geo = clamp((sec - HOLD) / 1.4, 0, 1), f = this.fontPx(), [px, py] = this.pad();
    this.stations.forEach((s, i) => {
      const e = this.els.get(s.id); if (!e) return;
      const sp = e.firstElementChild as HTMLElement, a = this.at(s), m = this.metro, k = m ? ease(geo * 1.12 - (this.order[i] ?? 0) * 0.12) : 0;
      const x = a[0] * this.s + (m ? (m.nodes[i][0] - a[0] * this.s) * k : 0), y = a[1] * this.s + (m ? (m.nodes[i][1] - a[1] * this.s) * k : 0);
      e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
      const L = this.living[i], M = m?.labels[i], onMap = !!M && sec > 1.5;
      // Names step out while the network moves, and come back as print with the stops.
      sp.style.opacity = String(!M || sec <= 0.1 ? 1 : onMap ? smooth((sec - 2.65 - (0.35 * i) / this.stations.length) / 0.3) : 1 - smooth((sec - 0.1) / 0.25));
      const node = this.plan && this.plan.net.nodes[i] ? this.plan.net.nodes[i] : a;
      const lx = L ? L.x - node[0] * this.s : 14, ly = L ? L.y - node[1] * this.s : 14, mx = M ? M.x - m!.nodes[i][0] - px : lx, my = M ? M.y - m!.nodes[i][1] - py : ly;
      sp.style.transform = `translate(${(onMap ? mx : lx).toFixed(2)}px,${(onMap ? my : ly).toFixed(2)}px)`;
      const lines = onMap ? M!.lines : (L?.lines ?? 1), two = lines === 2 ? splitName(s.name) : null, txt = two ? two.join('\n') : s.name;
      if (sp.textContent !== txt) sp.textContent = txt;
      sp.style.fontSize = `${f * (onMap ? (m!.labelScale ?? 1) : 1)}px`; sp.style.padding = `${py}px ${px}px`;
      if (e.classList.contains('print') !== onMap) e.classList.toggle('print', onMap);
    });
    if (stage.organism && this.oatV && (this.pub > 0 || this.dragging)) this.setOats();
  }
  private rebuilt = 0;
  dragging = false;
  move() { this.dragging = true; this.place(); this.dirty = true; stage.wake(); }

  private setOats() {
    if (!stage.organism) return;
    const n = this.stations.length; if (this.oatData.length !== n * 8) this.oatData = new Float32Array(n * 8);
    const geo = clamp((this.pub * PUBLISH - HOLD) / 1.4, 0, 1);
    this.stations.forEach((s, i) => {
      const a = this.at(s), m = this.metro, k = m ? ease(geo * 1.12 - (this.order[i] ?? 0) * 0.12) : 0, d = this.oatData;
      d[i * 8] = a[0] + (m ? (m.nodes[i][0] / this.s - a[0]) * k : 0); d[i * 8 + 1] = a[1] + (m ? (m.nodes[i][1] / this.s - a[1]) * k : 0);
      d[i * 8 + 2] = this.o.oat ?? 24; d[i * 8 + 4] = s.id * 2.1 + 0.4; d[i * 8 + 5] = s.id * 1.37 + 0.3;
    });
    this.oatV = stage.organism.oats(this.oatData, this.oatV);
  }

  /** Can be asked for at any time; it happens as soon as the plan has settled. */
  publish(on: boolean) { if (on && this.stations.length < 2) return; this.target = on ? 1 : 0; if (on) { this.warp = 3; } this.dirty = true; this.onpublish?.(on); stage.wake(); }
  /** The map is up, or on its way: asked for and begun. */
  get printed() { return this.target > 0 && this.pub > 0; }
  get settled() { return this.t > 5.9 && this.swap >= 1 && !this.busy; }

  /** Lamp under the pointer, in world units. */
  shine(x: number, y: number, held: boolean) {
    if (held) { if (!this.live) { this.live = { x, y, r: this.lampR, held: true }; this.liveMax = 1; } this.live.x = x; this.live.y = y; this.live.held = true; }
    else if (this.live) this.live.held = false;
    this.el.classList.toggle('holding', held);
    this.dirty = true; stage.wake();
  }
  lampR = 92;
  object(x: number, y: number) { const b = this.place0; this.objections = [...this.objections, { id: ++lampIds, x: (x - b[0]) / b[2], y: (y - b[1]) / b[3] }].slice(-5); this.unpublish(); this.request('lamp', [x, y]); this.onobject?.(); }
  /** Take back one lamp, or all of them. The stations stay. */
  withdraw(id?: number) {
    const gone = this.objections.find((o) => o.id === id), rest = id === undefined ? [] : this.objections.filter((o) => o.id !== id); if (rest.length === this.objections.length) return;
    this.objections = rest; this.live = null; this.unpublish(); this.request('edit', gone ? this.at(gone) : null); this.onobject?.();
  }
  /** Show another dish's stations and lamps here, without fuss. */
  mirror(d: Dish) { this.plannedIn = d.planFrame; this.objections = d.objections.slice(); this.terrainF = d.terrainF; this.pub = 0; this.unpublish(); if (!d.terrainF.length) this.terrain = []; this.set(d.stations.map((s) => ({ ...s })), 'still'); }
  /** Only the lamps changed, over there: take the new plan as it is. */
  mirrorLamps() { this.live = null; this.pub = 0; this.unpublish(); this.request('still'); }
  /** A small button hangs at the rim of each lamp that was left, to take it back. Never under the finger that left it. */
  private mark() {
    if (!this.o.labels || this.o.dark) return;
    const on = new Set(this.objections.map((o) => o.id)); for (const [id, b] of this.marks) if (!on.has(id)) { b.remove(); this.marks.delete(id); }
    for (const o of this.objections) {
      let b = this.marks.get(o.id);
      if (!b) {
        const n = document.createElement('button'); let armed = false; b = n; n.type = 'button'; n.className = 'lamp-mark'; n.innerHTML = '<span>Withdraw</span>'; this.marks.set(o.id, n); this.layer.append(n);
        // A press has to begin on the button to count. Lifting a finger that was holding a lamp does not.
        n.addEventListener('pointerdown', () => { armed = true; }); n.addEventListener('click', (e) => { if (e.detail > 0 && !armed) return; this.withdraw(o.id); });
      }
      const p = this.at(o), q = this.markAt(o); let near = '', bd = 1e9; for (const s of this.stations) { const a = this.at(s), d = Math.hypot(a[0] - p[0], a[1] - p[1]); if (d < bd) { bd = d; near = s.name; } }
      b.setAttribute('aria-label', `Withdraw the lamp near ${near}`); b.style.left = `${q[0]}px`; b.style.top = `${q[1]}px`;
    }
  }
  /** On the rim, at whichever corner is inside the dish and clearest of stations. */
  private markAt(o: Objection): Pt {
    const p = this.at(o), d = (this.lampR * this.s + 18) * 0.7071; let best: Pt = [p[0] * this.s, p[1] * this.s], bv = -1e9;
    for (const [x, y] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
      const q: Pt = [p[0] * this.s + x * d, p[1] * this.s + y * d]; let v = q[0] < WORD + 4 || q[1] < 30 || q[0] > this.W - WORD - 4 || q[1] > this.H - 30 ? -1000 : 0, near = 150;
      for (const s of this.stations) { const a = this.at(s); near = Math.min(near, Math.hypot(a[0] * this.s - q[0], a[1] * this.s - q[1])); } v += near; if (v > bv) { bv = v; best = q; }
    }
    return best;
  }
  markOf(id: number) { return this.marks.get(id); }

  lostGl() { this.flood = this.body = this.swapV = undefined; this.oatV = undefined; this.dirty = true; }

  update(dt: number): boolean {
    this.tick?.(dt);
    if (!stage.organism && !stage.flat) return true; // shaders still compiling: hold the first drawing
    if (stage.still || stage.flat) {
      this.t = this.onlyFlood ? 2.9 : freeze !== null && freeze < 90 && this.plan ? freeze : 99;
      const damp = this.wet[2] > 300; if (damp !== this.wasDamp) { this.wasDamp = damp; this.dirty = true; }
      if (Math.abs(this.dry - this.lastDry) > 0.02 || (this.wet[2] > 0 && stage.organism)) { this.lastDry = this.dry; this.dirty = true; } this.swap = 1; this.pulse = freeze ?? 0; if (this.handswap) this.swap = 0.24;
      if (this.pub !== this.target && (this.target === 0 || this.hasMap)) {
        // Without WebGL the map still draws itself; with reduced motion it is simply there.
        const from0 = this.pub === 0; this.pub = stage.still ? this.target : clamp(this.pub + (this.target ? 1 : -1.45) * (dt / PUBLISH), 0, 1); if (from0 && this.pub > 0) this.onpublish?.(true); this.place(); this.dirty = true;
      }
      const on = this.live?.held ? 1 : 0; if (on !== this.liveOn) { this.liveOn = on; this.dark = on; this.dirty = true; if (!on) this.live = null; }
      return !stage.still;
    }
    const wait = !this.armed || this.manual || (this.busy && this.t >= 2.2 && !this.plan), was = this.t < 5.9 || this.swap < 1;
    if (!wait) this.t = Math.min(99, this.t + dt * this.warp);
    if (this.swap < 1 && !this.manual) this.swap = Math.min(1, this.swap + (dt / 2.3) * this.warp);
    if (was && this.settled) { this.onsettle?.(); const w = this.waiting.shift(); if (w) this.graft(w); }
    this.pulse += dt;
    const goal = this.target;
    if (this.pub !== goal) {
      if (goal === 0) this.pub = Math.max(0, this.pub - (dt / PUBLISH) * 1.45);
      else if (this.hasMap && this.settled) { this.warp = 1; const from0 = this.pub === 0; this.pub = Math.min(1, this.pub + dt / PUBLISH); if (from0) this.onpublish?.(true); }
      this.place();
    } else if (goal === 0) this.warp = 1;
    if (this.live) {
      // Once the new plan has formed, whatever still has to stand in the light is allowed back, thinner.
      this.liveMax += ((this.objections.length && this.swap > 0.7 && !this.busy ? 0.55 : 1) - this.liveMax) * Math.min(1, dt * 4);
      const on = this.live.held ? 1 : 0; this.liveOn += (on - this.liveOn) * Math.min(1, dt * (on ? 7 : 5)); 
      if (!on && this.liveOn < 0.01) { this.live = null; this.liveOn = 0; }
    }
    this.dark += ((this.live?.held ? 1 : 0) - this.dark) * Math.min(1, dt * 6);
    this.dirty = true;
    return true;
  }

  draw() {
    this.dirty = false;
    const soft = this.dpr; if (this.metro && this.pub * PUBLISH >= 2.74) this.dpr = this.fine; // lines and stops are drawn at full sharpness
    const cw = Math.round(this.W * this.dpr), ch = Math.round(this.H * this.dpr); if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
    const f = this.frame, sec = this.pub * PUBLISH, org = stage.organism, sg = this.o.sign?.() ?? 0;
    f.cssW = this.W; f.cssH = this.H; f.dpr = this.dpr; f.scale = this.s; f.worldW = this.w; f.worldH = this.h;
    f.t = this.t; f.pulse = this.pulse; f.flow = 46 * Math.sin(this.pulse * 0.62); f.fan = this.fan * (stage.still ? 1 : 0.985 + 0.03 * Math.sin(this.pulse * 0.5)); f.swap = this.swap;
    f.pub = clamp((sec - HOLD) / 1.4, 0, 1); f.paper = smooth((sec - HOLD) / 1.2); f.relief = 1 - smooth((sec - 1) / 0.75); f.flat = smooth((sec - 1.1) / 0.65); f.flood = clamp((sec - 1.6) / 1.05, 0, 1); f.mapR = this.stroke() / 2 / this.s;
    f.dry = this.dry; f.dark = Math.max(this.dark * 0.9, this.night); f.dose = this.liveMax * this.liveOn; f.oatDim = f.dark;
    f.lamps.length = 0; if (!this.o.dark) for (const l of this.terrain) f.lamps.push({ ...l, on: 0.8 * (1 - f.paper) }); 
    f.terrain = f.lamps.length; if (!this.o.dark) for (const q of this.objections) f.lamps.push({ ...this.lit(q), on: 0.3 * (1 - f.paper) }); f.fixed = f.lamps.length;
    if (this.live) f.lamps.push({ x: this.live.x, y: this.live.y, r: this.live.r, on: this.liveOn });
    f.sign = sg ? [-50, -50, this.w + 50, sg / this.s] : null; f.dish = this.o.disc ? [this.w / 2, this.h / 2, Math.min(this.w, this.h) / 2 - 1] : null;
    if (org && this.oatV && this.oatData.length) {
      // Oats in the pool of a lamp are lit; the rest dim with the room.
      let ch = false; const l = this.live; for (let i = 0; i < this.oatData.length; i += 8) { const v = l && Math.hypot(this.oatData[i] - l.x, this.oatData[i + 1] - l.y) < l.r ? this.liveOn : 0; if (v !== this.oatData[i + 6]) { this.oatData[i + 6] = v; ch = true; } }
      if (ch) this.oatV = org.oats(this.oatData, this.oatV);
    }
    const c = this.c, W = this.cv.width, H = this.cv.height, vec = this.metro ? clamp((sec - 2.6) / 0.14, 0, 1) : 0;
    if (vec < 1) {
      if (org) {
        if (!this.body && (this.plan || this.handmade)) this.body = org.veins(this.plan?.body ?? this.handmade!);
        if (!this.swapV && this.handswap) this.swapV = org.veins(this.handswap);
        if (!this.flood && this.searchV) { this.flood = org.veins(this.searchV); this.searchV = null; }
        if (!this.oatV && this.stations.length) this.setOats();
        org.draw([this.t < 8 ? this.flood : undefined, this.onlyFlood ? undefined : this.swap < 1 ? (this.swapV ?? this.body) : this.body], this.oatV, f);
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.drawImage(org.canvas, 0, 0, W, H, 0, 0, W, H); this.wetIn();
      } else { c.setTransform(1, 0, 0, 1, 0, 0); drawFlat(c, this.onlyFlood ? this.reached() : (this.plan?.body ?? this.handmade), { w: this.w, h: this.h, scale: this.s * this.dpr, pub: f.pub, flat: f.flat, paper: f.paper, flood: f.flood, mapR: f.mapR, dry: this.wet[2] > 300 ? 0 : this.dry, dryBand: this.dryBand, lamps: f.lamps, signH: sg / this.s, oats: this.stations.map((_, i) => ({ x: this.nodeAt(i)[0] / this.s, y: this.nodeAt(i)[1] / this.s, r: (this.o.oat ?? 24) * 0.8 })), disc: f.dish }); }
    } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; c.fillRect(0, sg * this.dpr, W, H); }
    if (vec > 0 && this.metro) { c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); drawMap(c, this.metro, { lines: vec, spread: smooth((sec - 2.72) / 0.42), stops: clamp((sec - 2.7) / 0.7, 0, 1), names: smooth((sec - 3.15) / 0.35) }); }
    this.dpr = soft;
  }
  /** The living network on its own, in its planning proportions, for the poster. */
  portrait(width: number, then: (c: HTMLCanvasElement) => void) {
    const f = this.planFrame, w = f[0], h = f[1], st = this.stations.map((s): Pt => [s.x * w, s.y * h]), short = Math.min(w, h), oat = this.o.oat ?? 24, org0 = this.stations.map((s) => s.id);
    const terrain = this.terrainF.map((l) => ({ x: l.x * w, y: l.y * h, r: l.r * short })), left = this.objections.map((o) => ({ x: o.x * w, y: o.y * h, r: this.lampR }));
    stage.ask({ dish: 'portrait', kind: 'plan', mode: 'still', from: null, shown: 0, ask: { ...this.ask(), stations: st, w, h, box: undefined, lamps: [...terrain, ...left], secs: 0,
      // The same fans, on the same stations, as on the dish it is a picture of.
      fans: this.plan?.fans.map((q) => ({ ...q, x: (q.x / this.w) * w, y: (q.y / this.h) * h })) } }, (r) => {
      if (r.kind !== 'plan') return; const cw = Math.round(width), ch = Math.round((width * h) / w), out = document.createElement('canvas'), c = out.getContext('2d')!, org = stage.organism; out.width = cw; out.height = ch;
      const lamps = [...terrain.map((l) => ({ ...l, on: 0.8 })), ...left.map((l) => ({ ...l, on: 0.3 }))], scale = cw / w;
      if (org) {
        const v = org.veins(r.plan.body), o = org.oats(Float32Array.from(st.flatMap((p, i) => [p[0], p[1], oat, 0, org0[i] * 2.1 + 0.4, org0[i] * 1.37 + 0.3, 0, 0])));
        org.draw([v], o, { ...this.frame, cssW: cw, cssH: ch, dpr: 1, scale, worldW: w, worldH: h, t: 99, pulse: 1, flow: 0, fan: 1, swap: 1, pub: 0, paper: 0, relief: 1, flat: 0, flood: 0, dry: 0, wet: [0, 0, 0], dryBand: [0, 0], dark: 0, dose: 0, oatDim: 0, lamps, terrain: terrain.length, fixed: lamps.length, sign: null, dish: null });
        c.drawImage(org.canvas, 0, 0, cw, ch, 0, 0, cw, ch); org.free(v); org.free(o);
      } else drawFlat(c, r.plan.body, { w, h, scale, pub: 0, flat: 0, paper: 0, flood: 0, mapR: 5, dry: 0, dryBand: [0, 0], lamps, signH: 0, oats: st.map((p) => ({ x: p[0], y: p[1], r: oat * 0.8 })), disc: null });
      then(out);
    });
  }
  /** The part of the search tree the front has got to, for the flat renderer. */
  private reached() {
    const v = this.searchV; if (!v) return null; const out: number[] = [];
    for (let i = 0; i < v.length; i += STRIDE) if (v[i + 13] < this.t) { const at = out.length; for (let k = 0; k < STRIDE; k++) out.push(v[i + k]); if (v[i + 13] > this.t - 0.22) out[at + 8] = out[at + 9] = 6; }
    return Float32Array.from(out);
  }
  /** The first drawing is flat; the lit one comes up through it. */
  private under: HTMLCanvasElement | null = null; private fade = 0; drawnWet = false;
  keepUnder() { const u = document.createElement('canvas'); u.width = this.cv.width; u.height = this.cv.height; u.getContext('2d')!.drawImage(this.cv, 0, 0); this.under = u; this.fade = performance.now(); }
  private wetIn() {
    this.drawnWet = true; if (!this.under) return;
    const k = clamp((performance.now() - this.fade) / 380, 0, 1); if (k >= 1 || stage.still) { this.under = null; return; }
    this.c.globalAlpha = 1 - k; this.c.drawImage(this.under, 0, 0, this.cv.width, this.cv.height); this.c.globalAlpha = 1;
  }
  /** World point under a pointer. */
  point(e: { clientX: number; clientY: number }): Pt { const r = this.el.getBoundingClientRect(); return [(e.clientX - r.left) / this.s, (e.clientY - r.top) / this.s]; }
}
