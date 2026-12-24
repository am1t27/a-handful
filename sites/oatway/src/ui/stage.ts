import { Organism } from '../gl/organism.ts';
import type { Job, Reply } from '../model/worker.ts';
import type { Dish } from './dish.ts';

const q = new URLSearchParams(location.search);
export const freeze = q.has('freeze') ? Number(q.get('freeze')) || 0 : null;
export const seed = Number(q.get('seed')) || 4;
const motion = matchMedia('(prefers-reduced-motion: reduce)');

/** Shared clock, renderer and planner for every dish on the page. */
class Stage {
  /** Null while shaders compile, and for good if this browser cannot run them (`flat`). */
  organism: Organism | null = null; flat = q.has('nogl');
  private begun: Promise<void> | null = null;
  /** Called once the first drawing of the hero is on screen. */
  start() {
    return (this.begun ??= (async () => {
      if (this.flat) return;
      this.organism = await Organism.create(); this.flat = !this.organism;
      this.organism?.canvas.addEventListener('webglcontextlost', () => { this.organism = null; this.flat = true; for (const d of this.dishes) d.lostGl(); this.wake(); });
      for (const d of this.dishes) d.dirty = true; this.wake();
    })());
  }
  dishes: Dish[] = [];
  still = motion.matches || freeze !== null;
  dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
  // The visitor's own plan never queues behind the illustrations, and is known wherever it is shown.
  private workers: Worker[] = [];
  private n = 0; private last = 0; private raf = 0;
  frames: ((dt: number) => void)[] = [];

  constructor() {
    // Whatever happens to one reply, the planner is free again afterwards.
    this.hear = (e: MessageEvent<Reply>) => {
      const r = e.data, then = this.asked.get(r.id); this.asked.delete(r.id);
      try { this.dishes.find((d) => d.id === r.dish)?.receive(r); }
      finally { try { then?.(r); } finally { this.freed(r); this.wake(); } }
    };
    motion.addEventListener('change', () => { this.still = motion.matches; this.wake(); });
    document.addEventListener('visibilitychange', () => { this.last = 0; this.wake(); });
  }
  private hear: (e: MessageEvent<Reply>) => void;
  private worker(i: number) { return (this.workers[i] ??= Object.assign(new Worker(new URL('../model/worker.ts', import.meta.url), { type: 'module' }), { onmessage: this.hear })); }
  private asked = new Map<number, (r: Reply) => void>();
  /** Jobs nobody is waiting for: the picture on the poster and the last scene. They go when the planner has nothing else to do. */
  private later: Job[] = []; private doing = 0;
  private send(j: Job) { const front = ['plan', 'lamp', 'dry', 'portrait'].includes(j.dish); if (front) this.doing++; this.worker(front ? 0 : 1).postMessage(j); }
  private freed(r: Reply) { if (r.kind === 'search' || !['plan', 'lamp', 'dry', 'portrait'].includes(r.dish)) return; this.doing = Math.max(0, this.doing - 1); if (!this.doing) setTimeout(() => { if (!this.doing) { const j = this.later.shift(); if (j) this.send(j); } }, 120); }
  ask(j: Job extends infer J ? (J extends Job ? Omit<J, 'id'> : never) : never, then?: (r: Reply) => void) { const id = ++this.n; if (then) this.asked.set(id, then); const job = { ...j, id } as Job; if (['dry', 'portrait'].includes(j.dish) && (this.doing || this.later.length)) { for (const q of this.later) if (q.dish === j.dish) this.asked.delete(q.id); this.later = this.later.filter((q) => q.dish !== j.dish); this.later.push(job); } else this.send(job); return id; }
  private gaps: number[] = []; private trial: { dpr: number; gap: number } | null = null; private fixed = false;
  /** Drop resolution when frames are slow, but only keep the drop if it helped: some displays simply run at 30 Hz. */
  private pace(gap: number) {
    if (this.fixed) return;
    this.gaps.push(gap); if (this.gaps.length < 45) return;
    const mid = this.gaps.sort((a, b) => a - b)[22]; this.gaps = [];
    const set = (v: number) => { this.dpr = v; for (const d of this.dishes) d.resize(false); };
    if (this.trial) { const t = this.trial; this.trial = null; if (mid > t.gap * 0.85) { this.fixed = true; set(t.dpr); return; } }
    if (mid > 23 && this.dpr > 1) { this.trial = { dpr: this.dpr, gap: mid }; set(Math.max(1, this.dpr - 0.5)); }
  }
  wake() { if (!this.raf && !document.hidden) this.raf = requestAnimationFrame(this.tick); }
  private tick = (now: number) => {
    this.raf = 0;
    const gap = this.last ? now - this.last : 16, dt = Math.min(0.05, gap / 1000); this.last = now;
    let drew = 0, again = false;
    for (const f of this.frames) f(dt);
    for (const d of this.dishes) { if (!d.visible) continue; if (d.update(dt)) again = true; if (d.dirty) { d.draw(); drew++; } }
    // Slow frames in a row: fewer pixels, same picture.
    if (drew && gap < 200) this.pace(gap);
    if (again) this.wake(); else this.last = 0;
  };
}
export const stage = new Stage();
