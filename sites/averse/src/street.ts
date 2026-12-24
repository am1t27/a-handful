import * as THREE from 'three';
import Lenis from 'lenis';
import { W, FREEZE, REDUCED, COARSE, q, measure, readWeather, weather, closing, clamp, damp, lerp, smooth, rnd } from './world';
import { CANOPIES } from './data';
import { rasterise } from './paint';
import { Ground } from './ground';
import { Air, type Umb } from './air';
import { Crowd, CROWN, CANOPY_R, M, UP, smoothShut, type Person } from './crowd';
import { OPEN_R } from './rig';
import { Making } from './making';
import { Wreck } from './mending';
import { ui, type Ui } from './ui';
import { rain as sound } from './sound';
import { noWebGL } from './still';

const HERO = 0, WRECK = 1, YOU = 2, STAND = 3, CROWD = 9;
const Yv = new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s1 = new THREE.Vector2();
export const linear = CANOPIES.map((c) => { const v = [1, 3, 5].map((i) => (parseInt(c.a.slice(i, i + 2), 16) / 255) ** 2.2); return v as [number, number, number]; });

export const you = {
  mx: 0, my: 0, has: false,              // pointer in window pixels
  sx: 0, sy: 0,                          // where the canopy sits in the window
  x: 0, z: 0, spin: 0, yaw: .3, pal: 2, shown: 0, water: 1, held: false, hold: 0, keys: false, clear: null as DOMRect | null, shut: false, lift: 0, lifted: false,
  R: 0,
};

export async function start() {
  history.scrollRestoration = FREEZE !== null ? 'manual' : 'auto';
  await Promise.all([document.fonts.load('700 100px "Barlow Condensed"'), document.fonts.load('400 18px Barlow'), document.fonts.load('600 18px Barlow')]).catch(() => 0);
  const panel = ui(you);
  const probe = document.createElement('canvas').getContext('webgl2');
  if (q.has('nogl') || !probe) { noWebGL(); panel.still(); (window as any).__ready = true; return; }
  if (import.meta.env.DEV) { const d = probe.getExtension('WEBGL_debug_renderer_info'); console.info(d ? probe.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2'); }
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  document.documentElement.classList.add('gl');
  try { await new Street(panel).boot(); } catch (e) { console.error(e); document.documentElement.classList.remove('gl'); noWebGL(); panel.still(); }
  (window as any).__ready = true;
}

class Street {
  ground = new Ground(document.getElementById('ground')!); air = new Air(document.getElementById('air')!, innerWidth < 700 ? 420 : 1100);
  crowd = new Crowd(); making: Making; wreck: Wreck; lenis: Lenis | null = null; t = 0; last = 0; prevScroll = -1; still = REDUCED || FREEZE !== null; dirty = true;
  spots: { x: number; z: number; r: number }[] = []; swap = { from: -1, to: -1, k: 1 }; trail = Array.from({ length: 40 }, () => ({ x: 0, z: 0, a: 0 })); ti = 0; tw = 0; fc = 0; level = 0;
  self: Person;

  constructor(private panel: Ui) {
    this.making = new Making(this.air.umb[HERO]); this.wreck = new Wreck(this.air.umb[WRECK], this.air);
    this.crowd.p.length = 0; this.self = null!;
  }

  async boot() {
    this.layout(); await this.ground.first(); if (scrollY > innerHeight * .8 || FREEZE !== null) await this.ground.rest();
    this.crowd.build(); this.self = { ...this.crowd.p[1], carry: 0, child: false, h: 1, shut: 0, hat: 0, bald: false, on: true, coat: [.055, .062, .075] } as Person;
    const home = this.home(); you.sx = home.x; you.sy = home.y; you.mx = home.x; you.my = home.y;
    this.place(1);
    if (FREEZE !== null) { you.shown = 1; for (let i = 0; i < FREEZE * 60; i++) { this.t += 1 / 60; this.sim(1 / 60); } }
    if (REDUCED) this.t = 3.2;
    addEventListener('resize', () => { clearTimeout(this.rz); this.rz = setTimeout(() => this.layout(), 120) as unknown as number; });
    new ResizeObserver(() => { if (Math.abs(document.documentElement.scrollHeight - W.doc) > 2) { clearTimeout(this.rz); this.rz = setTimeout(() => this.layout(), 60) as unknown as number; } }).observe(document.querySelector('main')!);
    document.fonts.ready.then(() => this.layout());
    if (!REDUCED && !COARSE && FREEZE === null) { this.lenis = new Lenis({ lerp: .14, wheelMultiplier: 1, syncTouch: false, anchors: false }); }
    this.panel.go = (el: HTMLElement) => { const top = (n: Element) => n.getBoundingClientRect().top + scrollY, end = (n: Element) => n.getBoundingClientRect().bottom + scrollY;
      let y = top(el); if (el.id === 'mending') y = Math.max(y, end(el.querySelector('.copy')!) - innerHeight + 24); if (el.id === 'after') y = top(el.querySelector('h2')!) - innerHeight * .025;
      if (this.lenis) this.lenis.scrollTo(y, { duration: clamp(Math.abs(y - scrollY) / 2600, .9, 2.6), easing: (k: number) => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2) }); else scrollTo({ top: y, behavior: 'instant' }); };
    this.panel.pick = (i: number, quiet?: boolean) => this.pick(i, quiet); this.panel.poke = () => (this.dirty = true);
    this.panel.mend = this.wreck;
    addEventListener('scroll', () => (this.dirty = true), { passive: true }); addEventListener('pointermove', () => (this.dirty = true), { passive: true });
    this.last = performance.now(); this.frame(this.last + 1);
    requestAnimationFrame(this.loop); document.documentElement.classList.remove('early');
    const w = window as any; w.__street = this; w.__you = you;
    if (FREEZE === null) { await new Promise((r) => setTimeout(r, 700)); await this.ground.rest(); this.dirty = true; }
    this.photograph();
  }
  private rz = 0;
  /** the ticket prints the umbrella you can see, not a drawing of one */
  private photograph() { const can = new Map<number, HTMLCanvasElement>(), stick = new Map<number, HTMLCanvasElement>(), S = 1.5, get = (m: Map<number, HTMLCanvasElement>, k: number, f: () => HTMLCanvasElement) => m.get(k) ?? (m.set(k, f()), m.get(k)!);
    this.panel.art = { canopy: (p) => get(can, p, () => this.air.portrait('canopy', p, 0, 900 * S, 900 * S, 456 * S, 450 * S, 450 * S)), stick: (w) => get(stick, w, () => this.air.portrait('stick', 0, w, 760 * S, 260 * S, 700 * S, (610 - 700 * 1.62) * S, 76 * S)) }; this.panel.reprint(); }
  private loop = (n: number) => { requestAnimationFrame(this.loop); this.lenis?.raf(n); this.frame(n); };

  layout() {
    measure(); rasterise(); [this.ground.maxDpr, this.air.maxDpr] = this.ratios(); this.ground.resize(); this.air.resize();
    you.R = CANOPY_R * M() * W.D / (W.D - (CROWN * UP * .9 + .28) * M());
    this.spots = [...document.querySelectorAll<HTMLElement>('.square .spot')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, z: r.top + scrollY + r.height / 2, r: r.width / 2 }; });
    this.crowd.avoid = [...W.busy];
    if (this.crowd.p.length) this.crowd.build();
    const g = this.ground; const a = W.z.arrival, m = W.z.mending, U = W.U;
    g.cover.set(W.vw * (W.vw < 700 ? .72 : .70), a.y1 - 210 * U, 250 * U, 1);
    const wk = document.getElementById('wreck')!.getBoundingClientRect(); const gx = wk.left + 5; g.setGutter(gx); g.grate.set(gx, m.y0 + W.vh * .22, 136 * U, 1); this.wreck.at(gx - 60 * U, wk.top + scrollY); this.crowd.avoid.push({ x: gx - 330 * U, y: wk.top + scrollY - 220 * U, w: 480 * U, h: 440 * U }); const wl = this.wreck.size() * .8; W.busy.push({ x: this.wreck.x - wl, y: this.wreck.z - wl, w: wl * 2, h: wl * 2 });
    const mt = document.querySelector('.mat')!.getBoundingClientRect(); g.mat.set(mt.left, mt.top + scrollY, mt.width, mt.height);
    this.making.layout(); g.rail.set(this.making.foot + W.vh * .05, W.vh * .46); const hm = this.home(); g.pool.set(hm.x, hm.y - W.vh * .02, 330 * U); this.dirty = true;
  }

  private home() { return { x: W.vw * (COARSE || W.vw < 700 ? .56 : .70), y: W.vh * (COARSE || W.vw < 700 ? .80 : .80) }; }
  pick(i: number, quiet = false) {
    const s = this.swap, going = s.k < 1; if (!quiet && i === (going ? s.to : you.pal)) return; this.dirty = true; this.crowd.mine = i;
    if (going && !quiet && !this.still && i === you.pal) { this.swap = { from: s.to, to: i, k: 1 - s.k }; return; }      // changed your mind on the way: walk the swap back
    this.swap = { from: you.pal, to: i, k: quiet || this.still ? 1 : 0 }; if (this.still || quiet) you.pal = i;
  }

  private rx = 0; private ry = 0;
  private place(dt: number) {
    const h = this.home(); const free = you.has || you.keys; let tx = free ? you.mx : h.x, ty = free ? you.my : h.y;
    if (!free) { // resting: stand wherever covers least of what is on screen, as near home as possible
      const mk = this.making, stage = mk.stage, [sx, sz] = mk.at, R = you.R, x0 = R * .7, x1 = W.vw - W.kerb - R * .6; let best = 1e9, bx = tx, by = ty;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 10; j++) {
        const ax = i === 8 ? h.x : lerp(x0, x1, i / 7), ay = j === 10 ? W.vh + R * 1.95 : j === 9 ? h.y : lerp(R * .9, W.vh - R * .6, j / 8); let c = Math.hypot(ax - h.x, ay - h.y) * .6 + (j === 10 ? 90 : 0) + Math.hypot(ax - this.rx, ay - this.ry) * .15;
        for (const b of W.busy) { const t = Math.max(-R, b.y - W.scroll), bt = Math.min(W.vh, b.y - W.scroll + b.h); if (t > W.vh || bt < 0) continue; const d = Math.hypot(Math.max(b.x - ax, 0, ax - b.x - b.w), Math.max(t - ay, 0, ay - bt)); if (d < R) c += (1 - d / R) * 2400; const e = Math.hypot(Math.max(b.x - ax - R * .7, 0, ax + R * .7 - b.x - b.w), Math.max(t - ay - R * .6, 0, ay + R * .6 - bt)); if (e < R * .8) c += (1 - e / R) * 260; }
        for (const b of W.heads) { const t = b.y - W.scroll, d = Math.hypot(Math.max(b.x - ax, 0, ax - b.x - b.w), Math.max(t - ay, 0, ay - t - b.h)); if (t < W.vh && t + b.h > 0 && d < R) c += (1 - d / R) * 1100; }
        if (stage && j < 10) c += stage * (W.compact ? 4000 : 3200 * (1 - clamp(Math.hypot(ax - sx, ay - sz) / (W.vh * .95))));
        if (c < best) { best = c; bx = ax; by = ay; }
      } tx = this.rx = bx; ty = this.ry = by; }
    if (free) { // step to the nearest clear spot: off the thing being read, and off the umbrella on show
      const o = this.making.outline(), c = you.clear; if (c || o.on) {
        const R = you.R, sx = o.x1 - o.x, sy = o.y1 - o.y, sl = sx * sx + sy * sy || 1; let best = 1e9, bx = tx, by = ty;
        const over = (x: number, y: number, words = false) => { let k = 0;
          if (words && c) for (const b of W.heads) { const t = b.y - W.scroll, d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(t - y, 0, y - t - b.h)); if (d < R) k += (1 - d / R) * .8; }
          if (o.on) { const d = Math.hypot(x - o.x, y - o.y) - o.r; if (d < R) k += 1 - d / R; const t = clamp(((x - o.x) * sx + (y - o.y) * sy) / sl), e = Math.hypot(x - o.x - sx * t, y - o.y - sy * t); if (e < R * 1.12) k += 1.2 - e / R; }
          for (const b of W.busy) { const t = b.y - W.scroll; if (t > W.vh || t + b.h < 0) continue; const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(t - y, 0, y - t - b.h), d = Math.hypot(dx, dy), g = R * (y < t || x < b.x ? 1.35 : 1); if (d < g) k += 1 - d / g; }
          if (c) { const d = Math.hypot(Math.max(c.left - x, 0, x - c.right), Math.max(c.top - y, 0, y - c.bottom)); if (d < R) k += 1 - d / R; }
          return k; };
        if (over(tx, ty) > .06) { for (let i = 0; i <= 14; i++) for (let j = 0; j <= 9; j++) { const x = lerp(-R * .2, W.vw - W.kerb + R * .2, i / 14), y = lerp(-R * .2, W.vh + R * .3, j / 9), k = over(x, y, true), d = Math.hypot(x - tx, y - ty) + Math.hypot(x - this.rx, y - this.ry) * .12 + k * 1500 + (x < R * .4 || x > W.vw - W.kerb - R * .2 || y < R * .4 || y > W.vh - R * .3 ? 130 : 0); if (d < best) { best = d; bx = x; by = y; } }
          // slide along to the point nearest the pointer that is still clear
          for (let k = 0; k < 6; k++) { const mx = (bx + tx) / 2, my = (by + ty) / 2; if (over(mx, my, true) < .06) { bx = mx; by = my; } else { const qx = bx + (tx - bx) * .2, qy = by + (ty - by) * .2; if (over(qx, qy, true) < .06) { bx = qx; by = qy; } else break; } }
          tx = bx; ty = by; } this.rx = tx; this.ry = ty; } }
    if (free && you.shut) for (const b of W.busy) { // in the low sun your shadow is long, and it falls down and to the right
      const t = b.y - W.scroll, l = b.x - you.R * 2.5, u = t - you.R * 2.1; if (tx > l && tx < b.x + b.w + you.R * .5 && ty > u && ty < t + b.h + you.R * .5) { if (tx - l < ty - u) tx = l; else ty = u; } }
    const k = dt >= 1 ? 1e3 : free ? 11 : 3.4; you.sx = damp(you.sx, tx, k, dt); you.sy = damp(you.sy, ty, k, dt);
    const s = (W.D - (CROWN * UP + .28) * M()) / W.D; const x = W.vw / 2 + (you.sx - W.vw / 2) * s, z = W.scroll + W.vh / 2 + (you.sy - W.vh / 2) * s;
    if (dt > 0 && dt < 1) { const vx = (x - you.x) / dt, vz = (z - you.z) / dt; const a = this.self; const c = 2.6 * M(); const sp = Math.hypot(vx, vz), l = sp > c ? c / sp : 1; a.vx = damp(a.vx, vx * l, 8, dt); a.vz = damp(a.vz, vz * l, 8, dt); }
    you.x = x; you.z = z;
  }

  /** set the product stage before anyone moves: people keep out of it */
  private setStage(dt: number) {
    const mk = this.making, b = this.crowd.big; mk.step(dt); mk.pose(this.t); const u = mk.u, g = mk.stage;
    b.r = u.on ? Math.max(u.L * 1.9, g * Math.max(W.vw * .58, W.vh * .74)) : 0; b.x = lerp(u.x, W.vw / 2, g * .7); b.z = lerp(u.z, W.scroll + W.vh / 2, g * .7);
  }

  sim(dt: number) {
    this.setStage(dt);
    const inPorch = W.z.ticket && you.z > W.z.ticket.y0 + 90 * W.U && you.z < W.z.ticket.y1 - 90 * W.U;
    you.shown = damp(you.shown, 1, 3, dt); this.crowd.step(dt, you); this.place(dt);
    // spin: friction, and centrifugal water
    const a = this.self, m = M(); const sp = Math.hypot(a.vx, a.vz);
    if (you.held) { you.hold += dt; you.spin += Math.sign(you.spin || 1) * dt * 9; }
    you.spin = clamp(you.spin * Math.exp(-(you.held ? .5 : .95) * dt), -26, 26); you.yaw += you.spin * dt; you.water = clamp(you.water + dt * .22 * weather.rain * (inPorch ? 0 : 1) - Math.abs(you.spin) * dt * .034);
    const w = Math.abs(you.spin); if (w > 3.2 && you.water > .05 && dt > 0) {
      const R = CANOPY_R * m, y = CROWN * UP * m - R * .5; let nEmit = Math.min(9, (w * w * .010 + 1) * you.water * dt * 60); nEmit = Math.floor(nEmit + rnd());
      for (let i = 0; i < nEmit; i++) { const g = Math.floor(rnd() * 8) * Math.PI / 4 + Math.PI / 8 - you.yaw + (rnd() < .75 ? 0 : rnd() - .5), c = Math.cos(g), s = Math.sin(g); const v = you.spin * R * (.34 + rnd() * .16), o = Math.abs(v) * (.32 + rnd() * .3);
        this.air.drop(you.x + c * R, y, you.z + s * R, s * v + c * o + a.vx * .4, 40 * W.U + rnd() * 130 * W.U, -c * v + s * o + a.vz * .4, (1.5 + rnd() * 2.6) * Math.max(.7, W.U)); }
    }
    if (sp > 14) { let d = Math.atan2(a.vx, a.vz) - a.head; d -= Math.round(d / 6.28318) * 6.28318; a.head += d * (1 - Math.exp(-7 * dt)); }
    a.x = you.x; a.z = you.z; a.phase = (a.phase + Math.min(sp, 2.2 * m) * dt / (1.32 * m)) % 1; a.gait = damp(a.gait, clamp(sp / (.35 * m)), 7, dt); const cl = closing(W.scroll) > .60 ? 1 : 0; a.shut = clamp(a.shut + (cl ? 1 : -1) * dt / 1.5);
    you.shut = a.shut > .3; you.lift = damp(you.lift, you.lifted ? 1 : 0, 12, dt);
    // dry trail
    this.tw -= dt; if (this.tw < 0) { this.tw = .15; const p = this.trail[this.ti = (this.ti + 1) % 40]; p.x = you.x; p.z = you.z; p.a = 1; }
    for (const p of this.trail) p.a = Math.max(0, p.a - dt * .135 * (.3 + weather.rain));
    if (this.swap.k < 1) { this.swap.k = Math.min(1, this.swap.k + dt / .9); if (this.swap.k >= .5 && you.pal !== this.swap.to) { you.pal = this.swap.to; you.spin += 7; you.water = 1; } }
    this.wreck.step(dt, this.t);
    sound.set(weather.rain, inPorch ? 1 : 0, clamp(w / 14), W.z.mending ? clamp(1 - Math.abs(W.scroll + W.vh / 2 - (W.z.mending.y0 + W.z.mending.y1) / 2) / W.vh) : 0);
  }

  private carry(u: Umb, p: Person, pal: number, yaw: number, lean: number, m: number) {
    const f0 = Math.sin(p.head), f2 = Math.cos(p.head), k = p.h; const { fold, lower } = smoothShut(p.shut);
    u.on = true; u.pal = pal; u.yaw = yaw; u.open = 1 - fold; u.inv = 0; u.wet = weather.wet; u.L = (CANOPY_R * m * (p.child ? .84 : 1)) / OPEN_R; u.wood = p.seed > .6 ? 1 : p.seed > .3 ? 0 : 2;
    const bob = Math.abs(Math.cos(p.phase * 6.2832)) * .02 * p.gait * m, sway = Math.sin(p.phase * 6.2832) * .035 * p.gait;
    q1.setFromAxisAngle(t1.set(f2, 0, -f0), lean + sway * .5).multiply(q2.setFromAxisAngle(t1.set(f0, 0, f2), sway));
    const x = p.x + (f0 * .10 + f2 * .04) * m, z = p.z + (f2 * .10 - f0 * .04) * m, y = CROWN * UP * m * k + bob + (p === this.self ? .28 * m : (p.pal * 5 + Math.floor(p.seed * 7)) % 6 * .035 * m);
    if (lower > 0) { // down at the side, point forward, like a cane
      const mk = m * k, sw = Math.sin(p.phase * 6.2832) * .10 * p.gait, hx = p.x + (f2 * .30 + f0 * (.02 - sw)) * mk, hz = p.z + (-f0 * .30 + f2 * (.02 - sw)) * mk, hy = .86 * UP * mk;
      const r = .40, f = .60 + sw; const ex = p.x + (f2 * r + f0 * f) * mk, ez = p.z + (-f0 * r + f2 * f) * mk; t2.set(ex - hx, .05 * mk - hy, ez - hz).normalize(); q2.setFromUnitVectors(Yv, t2);
      q1.slerp(q2, lower); const H = 1.66 * u.L; t1.set(0, H, 0).applyQuaternion(q1); const k2 = lower; u.x = lerp(x, hx + t1.x, k2); u.y = lerp(y, hy + t1.y, k2); u.z = lerp(z, hz + t1.z, k2);
    } else { u.x = x; u.y = y; u.z = z; }
    u.q.copy(q1);
  }

  frame(now: number) {
    const real = Math.min(.25, (now - this.last) / 1000); this.last = now; const dt = Math.min(.045, real);
    W.scroll = scrollY; const jump = Math.abs(W.scroll - this.prevScroll);
    if (this.prevScroll >= 0 && jump > W.vh * .9) { this.setStage(1); this.crowd.scatter(); }
    if (this.still) { if (!this.dirty) return; this.dirty = false; }
    readWeather(W.scroll);
    if (this.still) { this.setStage(1); if (jump > 1 || this.prevScroll < 0) this.crowd.settle(); this.place(1); this.self.shut = closing(W.scroll) > .60 ? 1 : 0; you.shut = !!this.self.shut; this.self.x = you.x; this.self.z = you.z; for (const p of this.trail) p.a = 0; const p = this.trail[0]; p.x = you.x; p.z = you.z; p.a = 1; this.wreck.step(REDUCED ? 1 : 0, this.t); }
    else { this.t += dt; this.sim(dt); this.pace(real); }
    this.prevScroll = W.scroll;
    this.compose(); this.panel.frame(W.scroll);
    this.air.draw(this.t, this.still ? 0 : dt, 2, W.z.ticket ? [W.z.ticket.y0 + 60 * W.U, W.z.ticket.y1 - 60 * W.U] : null);
    { const g = this.making.stage, u = this.making.u; this.ground.stage.set(lerp(u.x, W.vw / 2, .3), lerp(u.z, W.scroll + W.vh / 2, .3), Math.max(W.vw * .62, W.vh * .8), g); }
    this.ground.draw(this.t, this.nd, this.nt);
  }
  private nd = 0; private nt = 0;

  private compose() {
    const m = M(), air = this.air, U = air.umb, pe = air.people; pe.begin(); const lo = W.scroll - 260 * W.U, hi = W.scroll + W.vh + 260 * W.U;
    for (let i = STAND; i < U.length; i++) U[i].on = false;
    // yours
    const a = this.self, lean = clamp(Math.hypot(a.vx, a.vz) / m * .09, 0, .24) + .03; this.carry(U[YOU], a, you.pal, you.yaw, lean, m); U[YOU].wet = you.water * weather.wet; const Y = U[YOU]; Y.y += you.lift * 130 * W.U; if (!a.shut) { Y.x = you.x; Y.z = you.z; } Y.seed = .37; Y.wood = this.panel.wood;
    const k = this.swap.k; if (k < 1) { const s = Math.sin(k * Math.PI); Y.y += s * 90 * W.U; Y.L *= 1 - s * .35; }
    pe.draw(a, 1 - smoothShut(a.shut).fold, weather.sun);
    for (let i = 0; i < this.crowd.n; i++) { const p = this.crowd.p[i], u = U[CROWD + i]; if (!p.on || p.z < lo || p.z > hi) continue; this.carry(u, p, p.pal, p.yaw, .06 + p.gait * .05, m); u.seed = p.seed; pe.draw(p, 1 - smoothShut(p.shut).fold, weather.sun); }
    // six on the square; the one you carry leaves its place empty
    this.spots.forEach((s, i) => { const u = U[STAND + i]; if (s.z < lo - 200 || s.z > hi + 200) return; const gone = i === you.pal && this.swap.k >= .5, flying = this.swap.k < 1 && (i === this.swap.to || i === this.swap.from);
      let kk = gone ? 0 : 1; if (flying) { const f = this.swap.k; kk = i === this.swap.to ? 1 - smooth(0, .5, f) : smooth(.45, 1, f); } if (kk < .01) return;
      const hov = this.panel.hover === i ? 1 : 0; this.hv[i] = this.still ? hov : damp(this.hv[i], hov, 8, .016); const h = this.hv[i];
      u.on = true; u.pal = i; u.L = (s.r * .93 / OPEN_R) * lerp(.55, 1, kk); u.y = u.L * .60 + h * 46 * W.U + (1 - kk) * 330 * W.U; const sc = (W.D - u.y) / W.D, cz = W.scroll + W.vh / 2;
      const tx = lerp(you.x, s.x, kk), tz = lerp(you.z, s.z, kk); u.x = lerp(W.vw / 2 + (tx - W.vw / 2) * sc, tx, 1 - kk); u.z = lerp(cz + (tz - cz) * sc, tz, 1 - kk); u.yaw = .4 + i * 1.3 + h * .5 + (1 - kk) * 3; u.open = lerp(.4, 1, smooth(0, .6, kk)); u.inv = 0; u.wet = weather.wet; u.seed = .11 + i * .13; u.wood = 0;
      const ta = i * 2.4 + .6; u.q.setFromAxisAngle(t1.set(Math.cos(ta), 0, Math.sin(ta)), .13 * (1 - h)); });
    this.wreck.pose(this.t);
    pe.end();
    // coloured light under the canopies
    let n = 0; const P = this.ground.pos, C = this.ground.col, cx = W.vw / 2, cz = W.scroll + W.vh / 2;
    for (const u of U) { if (!u.on || n > 38 || u.open < .3) continue; const H = u.y * .9, r = H / (W.D + H), c = linear[u.pal], j = n++ * 4; P[j] = u.x + (cx - u.x) * r; P[j + 1] = u.z + (cz - u.z) * r; P[j + 2] = u.L * 1.28 * u.open; C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; P[j + 3] = 1.32; C[j + 3] = .95 * clamp(1 - u.cut / 8) * (1 - .5 * clamp(u.inv));
      const q = W.D / (W.D - u.y), ax = cx + (u.x - cx) * q, ay = W.vh / 2 + (u.z - cz) * q, R = u.L * .87 * q; C[j + 3] *= clamp(1.1 + Math.min(ax, W.vw - ax, ay, W.vh - ay) / R); }      // no colour on the road without an umbrella in sight
    this.nd = n; let d = 0;
    for (const p of this.trail) if (p.a > .01) { const j = (n + d++) * 4; P[j] = p.x; P[j + 1] = p.z; P[j + 2] = CANOPY_R * m * 1.86; P[j + 3] = 0; C[j] = C[j + 1] = C[j + 2] = p.a; C[j + 3] = smooth(0, .7, p.a); }
    const sp = this.spots[you.pal]; if (sp && this.swap.k >= 1 && sp.z > lo && sp.z < hi) { const j = (n + d++) * 4; P[j] = sp.x; P[j + 1] = sp.z; P[j + 2] = sp.r * 1.12; P[j + 3] = 0; C[j] = C[j + 1] = C[j + 2] = C[j + 3] = 1; }
    this.nt = d;
  }
  private hv = [0, 0, 0, 0, 0, 0];

  /** Drop resolution before dropping frames. Half a second of evidence is enough to act. If a step down
      buys nothing, the browser is holding the rate back itself (battery saver, for one), so the detail
      goes back. After a long smooth stretch one step up is tried, once. */
  private sum = 0; private bad = 0; private fast = 1; private skip = 24; private before = 0; private smoothFor = 0; private tried = false; private capped = false; private probe = 0;
  private pace(dt: number) {
    if (this.capped || document.hidden || dt > .2) return; if (this.skip > 0) { this.skip--; return; }
    this.sum += dt; if (dt < this.fast) this.fast = dt; if (dt > .0205) this.bad++; if (++this.fc < 30) return;
    const avg = this.sum / this.fc, slow = this.bad >= 7 && avg > .0188, even = this.fast > avg * .8; this.sum = this.bad = this.fc = 0; this.fast = 1;
    if (this.probe) { this.capped = true; if (avg > this.probe * 1.1) { this.level = 3; this.detail(); } return; }         // was it really a cap? if not, stay low
    if (slow && this.level === 3) { if (even && avg > this.before * .9) { this.probe = avg; this.level = 0; this.detail(); } return; }   // evenly late at the lowest detail: a cap, not load
    if (slow) { if (!this.before) this.before = avg; this.level = Math.min(3, this.level + (avg > .026 && !this.tried ? 2 : 1)); this.smoothFor = 0; this.detail(); return; }
    this.before = 0; this.smoothFor += avg * 30; if (this.level && !this.tried && this.smoothFor > 14) { this.tried = true; this.level--; this.detail(); }
  }
  /** Canvas detail for this window: a fixed pixel budget, measured on an M2 at ratio 2, so a bigger window costs no more. */
  private ratios(): [number, number] {
    const l = this.level, k = Math.min(COARSE ? 1.35 : 1, Math.sqrt(1.12e6 / (W.vw * W.vh))), floor = l ? .7 : Math.min(1, devicePixelRatio || 1);
    return [Math.min(1.55, Math.max([1.15, 1, .85, .72][l] * k, floor * .88)), Math.min(2, Math.max([1.6, 1.4, 1.2, 1][l] * k, floor))];
  }
  private detail() { const [g, a] = this.ratios(); this.ground.setDpr(g); this.air.setDpr(a); this.skip = 6; this.dirty = true; }
}
void s1; void UP;
