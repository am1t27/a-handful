// Forty people with somewhere to be.
import { REDUCED, W, rnd, clamp, damp, smooth, lerp, closing, FREEZE, type Rect, type Head } from './world';

export const UP = 0.8;                  // heights are squeezed a little so the lens stays gentle
export const M = () => 288 * W.U;       // pixels to the metre
export const CROWN = 1.96, CANOPY_R = 0.45;

export type Person = {
  x: number; z: number; vx: number; vz: number; dx: number; dz: number; speed: number; head: number; phase: number; gait: number;
  on: boolean; wait: number; pal: number; yaw: number; shut: number; shutAt: number; seed: number; h: number; build: number;
  coat: [number, number, number]; legs: [number, number, number]; shoe: [number, number, number]; hair: [number, number, number]; hat: number; hatC: [number, number, number]; bald: boolean; long: boolean;
  carry: number; child: boolean; look: number; tilt: number; sway: number; stick: boolean; lead: number; stuck: number; part: number; tx: number; tz: number; lane: number;
};
const COATS: [number, number, number][] = [[.055, .062, .075], [.10, .115, .135], [.20, .205, .21], [.30, .285, .26], [.035, .04, .055], [.15, .135, .115], [.42, .42, .41], [.085, .10, .095]];
const LEGS: [number, number, number][] = [[.03, .035, .045], [.06, .075, .11], [.12, .12, .125], [.22, .21, .19]];
const SHOES: [number, number, number][] = [[.012, .012, .014], [.06, .032, .018], [.13, .075, .04], [.48, .48, .47], [.02, .025, .03]];
const HAIRS: [number, number, number][] = [[.035, .022, .015], [.10, .055, .025], [.27, .16, .07], [.42, .42, .43], [.17, .06, .025], [.012, .011, .012]];
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

function make(i: number): Person {
  const child = i % 11 === 5;
  return {
    x: 0, z: 0, vx: 0, vz: 0, dx: 1, dz: 0, speed: 1, head: 0, phase: rnd(), gait: 0, on: false, wait: 0,
    pal: i % 6, yaw: rnd() * 6.28, shut: 0, shutAt: 0.34 + rnd() * 0.3, seed: rnd(), h: child ? 0.68 : 0.95 + rnd() * 0.09, build: 0.92 + rnd() * 0.18,
    coat: pick(COATS), legs: pick(LEGS), shoe: pick(SHOES), hair: pick(HAIRS), hat: [0, 0, 1, 2, 0, 3][i % 6], hatC: pick(COATS), bald: i % 7 === 3, long: rnd() < 0.4,
    carry: [0, 1, 0, 2, 0, 3, 1, 0, 4, 0, 0, 1, 0, 4][i % 14], child, look: 0, tilt: 0, sway: rnd() * 6, stick: i % 5 === 2, lead: rnd() * 6, stuck: 0, part: -1, tx: 0, tz: 0, lane: 0,
  };
}

// The first people, given by where their canopies are 1.6 s after the page opens: fractions of the window, heading in
// degrees, colour. A fifth value of 1 measures the height down the wordmark instead, so it holds in any window. Placed so every letter of the name can be read before anyone walks across it.
const OPENING_WIDE = [
  [.325, .62, 14, 0, 1], [.575, -.07, 196, 4, 1], [.805, 1.02, 164, 3, 1], [.985, .48, 172, 1, 1], [.025, .06, 30, 5], [.50, 1.03, -12, 0], [.10, 1.42, -55, 4], [.62, 1.5, -100, 3], [.80, -.5, 95, 2],
];
const OPENING_TALL = [
  [.06, .80, 12, 0, 1], [.60, 1.02, -70, 3], [1.0, .62, 170, 1, 1], [.10, .94, -15, 4], [-1.4, .02, 25, 5], [.45, -.6, 80, 2], [.8, 1.5, -110, 0],
];

export class Crowd {
  p: Person[] = []; n = 0; avoid: Rect[] = []; big = { x: 0, z: 0, r: 0 }; mine = 2;
  private inside(h: Head) { let n = 0; const g = .5 * M(); for (let i = 0; i < this.n; i++) { const a = this.p[i]; if (a.on && a.x > h.x - g && a.x < h.x + h.w + g && a.z > h.y - g && a.z < h.y + h.h + g) n++; } return n; }
  build() {
    const n = clamp(Math.round((W.vw * W.vh) / (W.U * W.U * 44000)), 14, 38);
    if (!this.p.length) {
      for (let i = 0; i < 40; i++) this.p.push(make(i));
      this.n = n; this.open();
    }
    this.n = n;
  }
  private open() {
    const list = W.vw > W.vh * 0.9 ? OPENING_WIDE : OPENING_TALL; const H = CROWN * UP * M(), k = (W.D - H * .9) / W.D, cx = W.vw / 2, cz = W.scroll + W.vh / 2;
    this.p.forEach((a, i) => {
      if (i < list.length && W.scroll < W.vh * 0.4) {
        const [fx, y0, deg, pal, word] = list[i], w = W.heads[0], fy = word && w ? (w.y + w.h * y0 - W.scroll) / W.vh : y0; a.x = cx + (fx * W.vw - cx) * k; a.z = cz + (W.scroll + fy * W.vh - cz) * k;
        const r = (deg * Math.PI) / 180; a.dx = Math.cos(r); a.dz = Math.sin(r); a.pal = pal; a.on = true; a.child = false; a.h = 1; a.speed = 0.58 + rnd() * 0.16; a.x -= a.dx * a.speed * .6 * M() * 1.6; a.z -= a.dz * a.speed * .6 * M() * 1.6;
        if (REDUCED) { a.x += a.dx * a.speed * .96 * M(); a.z += a.dz * a.speed * .96 * M(); const h = W.heads[0], g = .42 * M(); if (h && a.x > h.x - g && a.x < h.x + h.w + g && a.z > h.y - g && a.z < h.y + h.h + g) a.z = h.y + h.h + .62 * M(); for (const o of this.avoid) if (a.x > o.x - g && a.x < o.x + o.w + g && a.z > o.y - g && a.z < o.y + o.h + g) a.on = false; }
        a.carry = (list === OPENING_WIDE ? [2, 0, 1, 0, 3, 0, 0, 4, 0, 0] : [0, 1, 0, 2, 0, 0, 0])[i] ?? 0;
      } else { this.spawn(a, true); }
      a.head = Math.atan2(a.dx, a.dz); a.vx = a.dx * a.speed * 0.6 * M(); a.vz = a.dz * a.speed * 0.6 * M();
    });
  }
  private density(z: number) {
    for (const s of W.zones) if (z >= s.y0 && z < s.y1) return s.id === 'arrival' ? (z < W.vh * 1.15 ? 0 : .3) : s.id === 'crossing' ? .72 : s.id === 'making' ? .08 : s.id === 'canopies' ? .26 : s.id === 'mending' ? .30 : s.id === 'ticket' ? 0 : z > s.y0 + (s.y1 - s.y0) * .56 ? .10 : .85;
    return .3;
  }
  private spawn(a: Person, anywhere = false, side = 0) {
    if (a.part >= 0) { const q = this.parts[a.part]; q.on = false; q.rest = a.part ? .3 + rnd() * .9 : .7; a.part = -1; }
    const m = 190 * W.U, lo = W.scroll - W.vh * 0.7, hi = W.scroll + W.vh * 1.7;
    const r = rnd(); let ang: number;
    if (anywhere) { a.x = rnd() * W.vw; a.z = lo + rnd() * (hi - lo); ang = pick([.6, -.6, 2.5, -2.5, .1, 3.0, 1.4, -1.5]) + (rnd() - .5) * .5; if (a.z > W.scroll - m && a.z < W.scroll + W.vh + m && W.scroll < W.vh * .4) a.on = false; }
    else if (side === 0 && r < 0.66) { const left = rnd() < 0.5; a.x = left ? -m : W.vw + m; a.z = lo + rnd() * (hi - lo); ang = (left ? 0 : Math.PI) + (rnd() - .5) * 1.5; }
    else { const top = side ? side < 0 : rnd() < 0.5; a.x = rnd() * W.vw; a.z = top ? lo + 8 : hi - 8; ang = (top ? 1 : -1) * (Math.PI / 2 + (rnd() - .5) * 1.7); }
    a.dx = Math.cos(ang); a.dz = Math.sin(ang); a.speed = a.child ? .8 : .78 + rnd() * .5; a.head = Math.atan2(a.dx, a.dz);
    a.on = rnd() < this.density(a.z) || (a.child && a.z > W.z.after.y0); a.wait = 0.6 + rnd() * 2.4; a.vx = a.dx * a.speed * .6 * M(); a.vz = a.dz * a.speed * .6 * M();
    if (a.on) for (const b of this.p) if (b !== a && b.on && Math.hypot(b.x - a.x, b.z - a.z) < 290 * W.U) { a.on = false; break; }
    if (a.on) for (let k = 0; k < 6; k++) { let same = false; for (const b of this.p) if (b !== a && b.on && b.pal === a.pal && Math.abs(b.x - a.x) < 640 * W.U && Math.abs(b.z - a.z) < 640 * W.U) { same = true; break; } if (!same && a.pal !== this.mine) break; a.pal = (a.pal + 1) % 6; }
    if (a.on && this.big.r > 0 && Math.hypot(a.x - this.big.x, a.z - this.big.z) < this.big.r * 1.1) a.on = false;
    a.pal = a.pal === this.mine ? (a.pal + 1 + Math.floor(rnd() * 5)) % 6 : a.pal;            // nobody else carries yours
    if (a.on) for (const h of W.heads) { const g = .75 * M(); if (a.x > h.x - g && a.x < h.x + h.w + g && a.z > h.y - g && a.z < h.y + h.h + g && !(h.walk && this.inside(h) <= h.cap)) { a.on = false; break; } }
    if (a.on) for (const o of this.avoid) if (a.x > o.x - 1.0 * M() && a.x < o.x + o.w + 1.0 * M() && a.z > o.y - 1.0 * M() && a.z < o.y + o.h + .8 * M()) { a.on = false; break; }
  }
  /** after a long jump along the street: everyone is simply somewhere else */
  scatter() { for (const a of this.p) this.spawn(a, true); }
  /** for stills: fill gaps and set each umbrella to where the weather wants it */
  settle() { const cl = closing(W.scroll), lo = W.scroll - W.vh * .7, hi = W.scroll + W.vh * 1.7; for (let i = 0; i < this.n; i++) { const a = this.p[i]; if (a.z < lo || a.z > hi) this.spawn(a, true); if (this.big.r > 0 && Math.hypot(a.x - this.big.x, a.z - this.big.z) < this.big.r) a.on = false; a.gait = 1; a.shut = cl > a.shutAt ? 1 : 0; a.look = a.child && a.shut ? 1 : 0; } }
  // The first screen is directed for as long as anyone watches: one part crosses the name on a diagonal, the
  // others keep to the open edges. A part is played by whoever is free, and is cast again soon after it ends.
  private parts: { rest: number; turn: number; on: boolean }[] = [.3, .9, .2, 1.9, 4.2, 3.4].map((rest, i) => ({ rest, turn: i > 2 ? 1 : 0, on: false }));
  /** routes as start and end, in window pixels at the height of a canopy, for a part and its turn */
  private route(part: number, turn: number, o: number[]) {
    const h = W.heads[0], m = M() * 1.2, e = M() * .66, w = W.vw, L = -e, R = w + e, foot = h.y + h.h, B = W.vh + e, copy = this.avoid[0], right = copy ? copy.x + copy.w : 0, small = W.compact;
    const set = (a: number, b: number, c: number, d: number) => { o[0] = a; o[1] = b; o[2] = c; o[3] = d; };
    if (part === 0) { const k = turn % 4, y = (f: number) => h.y + h.h * f; k === 0 ? set(L, y(.18), R, y(.74)) : k === 1 ? set(R, y(.86), L, y(.30)) : k === 2 ? set(L, y(.62), R, y(.12)) : set(R, y(.22), L, y(.70)); }
    else if (part === 1 || part === 4) { const y = h.y - m * .30; turn % 2 ? set(R, y, L, y - m * .10) : set(L, y - m * .12, R, y); }
    else if (small) { const y = W.vh + m * .02; part === 2 ? set(turn % 2 ? L : R, y, turn % 2 ? R : L, y + m * .2) : part === 3 ? set(L, W.vh + m * .22, R, W.vh + m * .16) : set(L, W.vh, R, W.vh); }
    else { const a = right + m * .62, z = Math.min(foot + m * .62, W.vh - m * .1); part === 2 ? (turn % 2 ? set(a, B, R, z) : set(R, z, a, B)) : part === 3 ? (turn % 2 ? set(R, z + m * .8, w * .60, B) : set(w * .74, B, R, z + m * .5)) : (turn % 2 ? set(w * .92, B, a - m * .1, z + m * .1) : set(a + m * .5, B, w * .97, B)); }
  }
  private cast(part: number) {
    let a: Person | null = null; for (let i = 0; i < this.n; i++) { const b = this.p[i]; if (!b.on && b.part < 0) { a = b; break; } }
    if (!a) for (let i = 0; i < this.n; i++) { const b = this.p[i]; if (b.part < 0 && (b.z > W.scroll + W.vh * 1.25)) { a = b; break; } } if (!a) return;
    const q = this.parts[part], k = (W.D - CROWN * UP * M() * .95) / W.D, cx = W.vw / 2, cz = W.vh / 2, o = this.o; this.route(part, q.turn++, o);
    a.x = cx + (o[0] - cx) * k; a.z = cz + (o[1] - cz) * k; a.tx = cx + (o[2] - cx) * k; a.tz = cz + (o[3] - cz) * k; for (let i = 0; i < this.n; i++) { const b = this.p[i]; if (b !== a && b.on && Math.hypot(b.x - a.x, b.z - a.z) < .9 * M()) { q.turn--; q.rest = .5; return; } }
    const l = Math.hypot(a.tx - a.x, a.tz - a.z); a.dx = (a.tx - a.x) / l; a.dz = (a.tz - a.z) / l; a.speed = part ? .62 + rnd() * .22 : .86; a.head = Math.atan2(a.dx, a.dz); a.vx = a.dx * a.speed * .6 * M(); a.vz = a.dz * a.speed * .6 * M(); a.on = true; a.part = part; a.stuck = 0; q.on = true;
    for (let t = 0; t < 6; t++) { let same = a.pal === this.mine; for (const b of this.p) if (b !== a && b.on && b.pal === a.pal && b.z < W.vh * 1.2) same = true; if (!same) break; a.pal = (a.pal + 1) % 6; }
  }
  private o = [0, 0, 0, 0];
  private direct(dt: number) {
    const live = W.scroll < W.vh * .55; for (let i = 0; i < (W.compact ? 5 : 6); i++) { const q = this.parts[i]; if (q.on || !live) continue; q.rest -= dt; if (q.rest <= 0 && (i || !this.p.some((a) => a.on && a.part < 0 && a.z > W.heads[0].y && a.z < W.heads[0].y + W.heads[0].h && a.x > 0 && a.x < W.vw * .9))) this.cast(i); }
  }
  private grace = 3.2;            // the opening is staged; right of way starts once it has played
  private fx = 0; private fz = 0;
  private open_(x: number, z: number) { const g = .7 * M(); for (const o of this.avoid) if (x > o.x - g && x < o.x + o.w + g && z > o.y - g && z < o.y + o.h + g) return false; return true; }
  /** turn aside before reaching a rectangle, towards its nearest edge */
  private steer(a: Person, o: Rect, g: number, dt: number) {
    const x0 = o.x - g, x1 = o.x + o.w + g, z0 = o.y - g, z1 = o.y + o.h + g, lx = a.x + a.vx * .9, lz = a.z + a.vz * .9; if (lx < x0 || lx > x1 || lz < z0 || lz > z1) return;
    const l = lx - x0, r = x1 - lx, t = lz - z0, b = z1 - lz, k = Math.min(l, r, t, b), w = 3, q = 1 - Math.min(1, dt * 2.6);
    if (k === l) { this.fx -= w; if (a.dx > 0) a.dx *= q; } else if (k === r) { this.fx += w; if (a.dx < 0) a.dx *= q; } else if (k === t) { this.fz -= w; if (a.dz > 0) a.dz *= q; } else { this.fz += w; if (a.dz < 0) a.dz *= q; }
  }
  step(dt: number, you: { x: number; z: number; shown: number }) {
    const m = M(), lo = W.scroll - W.vh * 0.7, hi = W.scroll + W.vh * 1.7, edge = 200 * W.U, sep = 1.34 * m, porch = W.z.ticket;
    const cl = closing(W.scroll);
    if (W.scroll > W.vh * .3) this.grace = 0; else this.grace -= dt; if (this.grace <= 1.2) this.direct(dt);
    for (const h of W.heads) { const n = this.inside(h); if (n >= h.cap) h.rest = 2.2; else if (n === 0 || h.walk) h.rest = Math.max(0, h.rest - dt); h.n = n; }
    for (let i = 0; i < this.n; i++) {
      const a = this.p[i];
      if (!a.on) { a.wait -= dt; if (a.wait < 0) this.spawn(a); continue; }
      if (a.z < lo) { this.spawn(a, false, W.scroll > 2 ? 1 : 0); continue; } if (a.z > hi) { this.spawn(a, false, -1); continue; }
      if (a.part < 0 && (a.x < -edge * 1.2 || a.x > W.vw + edge * 1.2)) { this.spawn(a); continue; }
      if (a.part >= 0) { // on a route: hold the line, whatever else pulls
        const ex = a.tx - a.x, ez = a.tz - a.z, l = Math.hypot(ex, ez); if (l < .5 * m) { this.spawn(a); a.on = false; a.wait = 1; continue; } a.dx = ex / l; a.dz = ez / l; }
      let ax = 0, az = 0;
      for (let j = 0; j < this.n; j++) {
        const b = this.p[j]; if (j === i || !b.on) continue; const ex = a.x - b.x, ez = a.z - b.z, d2 = ex * ex + ez * ez;
        if (d2 < sep * sep && d2 > 1) { const d = Math.sqrt(d2), w = (1 - d / sep) * 3.2; ax += (ex / d) * w - (ez / d) * w * .5; az += (ez / d) * w + (ex / d) * w * .5; }
      }
      if (you.shown > .3) { const ex = a.x - you.x, ez = a.z - you.z, R = 1.55 * m, d2 = ex * ex + ez * ez; if (d2 < R * R && d2 > 1) { const d = Math.sqrt(d2), w = (1 - d / R) * 3.4, s = ex * a.dz - ez * a.dx > 0 ? 1 : -1; ax += (ex / d) * w + a.dz * s * w * .6; az += (ez / d) * w - a.dx * s * w * .6; } }
      if (this.big.r > 0) { const ex = a.x - this.big.x, ez = a.z - this.big.z, R = this.big.r, d2 = ex * ex + ez * ez; if (d2 < R * R && d2 > 1) { const d = Math.sqrt(d2), w = (1 - d / R) * 9; ax += (ex / d) * w; az += (ez / d) * w; const o = a.dx * ex + a.dz * ez; if (o < 0) { a.dx -= (o * ex / d2) * dt * 3; a.dz -= (o * ez / d2) * dt * 3; } } }
      // a painted heading: one person crosses at a time, by the short way and at a good pace
      let brisk = 1;
      if (this.grace <= 0 && a.part < 0) for (const h of W.heads) { const g = .5 * m, inn = a.x > h.x - g && a.x < h.x + h.w + g && a.z > h.y - g && a.z < h.y + h.h + g; if (h.walk) { if (!inn && h.n >= h.cap) this.steer(a, h, .7 * m, dt); else continue; }
        else if (inn) { // out by the short way, unless something to read is waiting there
          const up = this.open_(a.x, h.y - .95 * m), dn = this.open_(a.x, h.y + h.h + .95 * m); const s = up !== dn ? (up ? -1 : 1) : !up ? 0 : Math.abs(a.dz) > .25 ? Math.sign(a.dz) : a.z - h.y < h.y + h.h - a.z ? -1 : 1;
          if (s) { a.dz = s; a.dx = clamp(a.dx, -.3, .3); } else { a.dx = a.x < h.x + h.w / 2 ? -1 : 1; a.dz = clamp(a.dz, -.2, .2); } brisk = 1.4; }
        else if (h.n >= h.cap || h.rest > 0) this.steer(a, h, .62 * m, dt); }
      ax += this.fx; az += this.fz; this.fx = this.fz = 0;
      if (a.part < 0 || (W.compact && a.part > 1)) for (const o of this.avoid) this.steer(a, o, (a.part < 0 ? .80 : .55) * m, dt);
      ax += this.fx; az += this.fz; this.fx = this.fz = 0;
      if (porch) { if (a.z < porch.y0 && a.z > porch.y0 - m * 1.2 && a.dz > 0) a.dz = -Math.abs(a.dz) - .02; if (a.z > porch.y1 && a.z < porch.y1 + m * 1.2 && a.dz < 0) a.dz = Math.abs(a.dz) + .02; }
      const dl = Math.hypot(a.dx, a.dz) || 1; let tx = a.dx / dl + ax, tz = a.dz / dl + az; const tl = Math.hypot(tx, tz) || 1; 
      // once it stops, a few of them slow down and look up
      const slow = lerp(1, a.child ? .12 : .72, a.shut); const v = a.speed * .60 * m * Math.min(1.15, tl) * slow * brisk;
      a.vx = damp(a.vx, (tx / tl) * v, 3.2, dt); a.vz = damp(a.vz, (tz / tl) * v, 3.2, dt);
      a.x += a.vx * dt; a.z += a.vz * dt;
      const sp = Math.hypot(a.vx, a.vz); if (sp > 6) { let d = Math.atan2(a.vx, a.vz) - a.head; d -= Math.round(d / 6.28318) * 6.28318; a.head += d * (1 - Math.exp(-5 * dt)); }
      // nobody stands about in the rain
      if (sp < .16 * m && a.shut < .5 && a.part < 0) { a.stuck += dt; if (a.stuck > 1.8) { a.stuck = 0; const t = Math.atan2(a.dz, a.dx) + 2 + rnd() * 2; a.dx = Math.cos(t); a.dz = Math.sin(t); } } else a.stuck = 0;
      a.phase = (a.phase + (sp * dt) / (STEP * 2 * m * (a.child ? .62 : 1))) % 1; a.gait = damp(a.gait, clamp(sp / (.3 * m)), 5, dt);
      const goal = cl > a.shutAt ? 1 : 0; a.shut = clamp(a.shut + (goal > a.shut ? 1 : -1) * dt / 1.5); if (Math.abs(goal - a.shut) < dt) a.shut = goal;
      a.look = damp(a.look, a.child && a.shut > .9 ? 1 : 0, 2, dt);
      a.yaw += Math.sin(a.sway + a.phase * 6.28) * dt * .10;
    }
  }
}
export const STEP = 0.66;
export const smoothShut = (s: number) => ({ fold: smooth(0, .55, s), lower: smooth(.5, 1, s) });
void FREEZE;
