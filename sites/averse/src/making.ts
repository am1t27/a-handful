// The one moment you see the inside. Everything here is a function of scroll, so it runs backwards too.
import * as THREE from 'three';
import type { Umb } from './air';
import { W, clamp, damp, lerp, smooth } from './world';
import { ribAt, runnerY } from './rig';
import { HOOK_R } from './air';
import { rain as sound } from './sound';

// s: scroll from the top of the section in window heights. x, y: window fractions of the pivot. L: rib length against the window.
// tilt, axis: degrees. yaw: turns. open. cut: panels taken off. at: which point of the stick is held at x, y. h: height towards the camera.
type Key = { s: number; x: number; y: number; L: number; tilt: number; axis: number; yaw: number; open: number; cut: number; at: number; h: number };
const K = (s: number, x: number, y: number, L: number, tilt: number, axis: number, yaw: number, open: number, cut: number, at: number, h: number): Key => ({ s, x, y, L, tilt, axis, yaw, open, cut, at, h });
const WIDE: Key[] = [
  // it stands in the street below the heading until the heading has been read, then rises
  K(-1.3, .64, 2.60, .19, 0, -143, .00, 1, 0, 0, .20), K(-.2, .64, 1.50, .19, 0, -143, .02, 1, 0, 0, .20), K(.34, .65, .98, .23, 3, -143, .05, 1, 0, 0, .22),
  K(.66, .67, .66, .34, 44, -142, .10, 1, 0, -.18, .29), K(.92, .68, .50, .43, 118, -140, .15, 1, 0, -.42, .33), K(1.10, .69, .47, .45, 134, -136, .19, 1, 0, -.45, .34),
  K(1.62, .69, .48, .45, 136, -130, .25, 1, 8, -.45, .34),
  K(1.95, .45, .48, .44, 132, -150, .30, 1, 8, -.48, .34), K(2.18, .31, .48, .44, 128, -215, .34, .96, 8, -.5, .34), K(2.58, .31, .48, .44, 118, -222, .38, .30, 8, -.62, .34),
  K(2.86, .66, .48, .44, 118, -150, .43, .34, 8, -.62, .34), K(3.04, .69, .48, .44, 124, -145, .45, 1, 8, -.5, .34), K(3.34, .69, .49, .45, 124, -142, .47, 1, 8, -.5, .34),
  K(3.70, .30, .50, .98, 100, -200, .555, 1, 8, -1.44, .34), K(4.14, .30, .50, 1.0, 97, -196, .545, 1, 8, -1.45, .34), K(4.55, .44, .50, .42, 60, -170, .66, 1, 0, -.6, .32), K(4.95, .52, .42, .21, 6, -160, .74, 1, 0, 0, .20), K(5.9, .60, -.55, .19, 0, -160, .80, 1, 0, 0, .20),
];
const TALL: Key[] = WIDE.map((k) => { const show = k.s > .8 && k.s < 4.4, grip = k.s > 3.6 && k.s < 4.3; return { ...k, x: show ? (grip ? .42 : .47) : k.x - .08, y: show ? (grip ? .30 : .27) : k.y, L: k.L * (grip ? .62 : show ? .68 : .82) }; });

const Y = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), v = new THREE.Vector3(), out = new THREE.Vector2();
type Tag = { el: HTMLElement; line: HTMLElement; from: number; to: number; ox: number; oy: number; p: (o: THREE.Vector3, u: Umb) => void; a: number };

export class Making {
  private k: Key = { ...WIDE[0] }; private kick = 0; private locked = true; private tags: Tag[] = []; s = -9;
  constructor(public u: Umb) {
    u.on = false; u.seed = .62; u.pal = 0; u.wood = 0;
    const host = document.getElementById('labels')!;
    const tag = (t: string, from: number, to: number, ox: number, oy: number, p: Tag['p']) => { const el = document.createElement('span'), line = document.createElement('i'); el.textContent = t; host.append(line, el); this.tags.push({ el, line, from, to, ox, oy, p, a: 0 }); };
    const polar = (o: THREE.Vector3, u: Umb, g: number, r: number, y: number) => { const th = (g + .5) * Math.PI / 4 - u.yaw; o.set(Math.cos(th) * r, y, Math.sin(th) * r); };
    const low = (u: Umb, dir: number) => { let best = 0, bv = -9; for (let g = 0; g < 8; g++) { polar(v, u, g, 1, 0); v.applyQuaternion(u.q); const k = v.x * dir + v.z * .4; if (k > bv) { bv = k; best = g; } } return best; };
    tag('Rib', 1.42, 1.86, 60, 70, (o, u) => { const [r, y] = ribAt(.82, u.open, 0); polar(o, u, low(u, 1), r, y); });
    tag('Stretcher', 2.12, 2.52, 70, 80, (o, u) => { const [r, y] = ribAt(.48, u.open, 0), g = low(u, 1); polar(o, u, g, (r + .045) / 2, (y + runnerY(u.open, 0)) / 2); });
    tag('Runner', 2.62, 3.4, 90, 60, (o, u) => o.set(0, runnerY(u.open, 0) - .05, 0));
    tag('Chestnut', 3.66, 4.24, 120, 30, (o, u) => o.set(Math.cos(u.yaw) * HOOK_R, -1.62 - HOOK_R * 1.02, -Math.sin(u.yaw) * HOOK_R));
  }
  /** the first poses hang from the foot of the heading, so more or less leading never brings the two together */
  layout() { const h = document.querySelector('#making h2')!.getBoundingClientRect(), z = W.z.making, d = (h.bottom + scrollY - z.y0) / W.vh - 1.08; this.keys = (W.compact || W.vw < W.vh * .95 ? TALL : WIDE).map((k) => (k.s < .8 ? { ...k, y: k.y + d } : k)); this.foot = h.bottom + scrollY; }
  private keys: Key[] = WIDE; foot = 0;
  /** the space the umbrella takes up in the window: a disc for the ribs, a line for the stick */
  readonly shape = { on: false, x: 0, y: 0, r: 0, x1: 0, y1: 0 };
  outline() {
    const o = this.shape; o.on = this.stage > .35; if (!o.on) return o; const u = this.u, cx = W.vw / 2, cz = W.scroll + W.vh / 2; const at = (x: number, y: number, z: number) => { v.set(x, y, z).applyQuaternion(u.q).multiplyScalar(u.L); const q = W.D / (W.D - u.y - v.y); out.set(cx + (u.x + v.x - cx) * q, W.vh / 2 + (u.z + v.z - cz) * q); };
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const [k, y] = ribAt(1.03, u.open, 0), a = i * Math.PI / 4 + Math.PI / 8 - u.yaw; at(Math.cos(a) * k, y, Math.sin(a) * k); l = Math.min(l, out.x); r = Math.max(r, out.x); t = Math.min(t, out.y); b = Math.max(b, out.y); }
    o.x = (l + r) / 2; o.y = (t + b) / 2; o.r = (r - l + b - t) / 4 * 1.12; at(0, -1.74, 0); o.x1 = out.x; o.y1 = out.y; return o; }
  /** how much of the stage is set: the road clears and darkens while the frame is on show */
  /** where the middle of the show is, in window pixels */
  get at(): [number, number] { return [this.k.x * W.vw, this.k.y * W.vh]; }
  get stage() { return this.u.on ? smooth(.45, .95, this.s) * (1 - smooth(4.75, 5.15, this.s)) : 0; }
  step(dt: number) {
    const z = W.z.making; if (!z) return; this.s = (W.scroll - z.y0) / W.vh; const u = this.u;
    u.on = this.s > -1.25 && this.s < 5.8; if (!u.on) return;
    const keys = this.keys; let i = 1; while (i < keys.length - 1 && this.s > keys[i].s) i++;
    const a = keys[i - 1], b = keys[i], p = keys[Math.max(0, i - 2)], n = keys[Math.min(keys.length - 1, i + 1)], t = clamp((this.s - a.s) / (b.s - a.s)); const k = this.k;
    // monotone cubic between poses
    for (const f in k) { const q = f as keyof Key; const d = b.s - a.s, m = (b[q] - a[q]) / d, m0 = (a[q] - p[q]) / Math.max(.001, a.s - p.s), m1 = (n[q] - b[q]) / Math.max(.001, n.s - b.s); const tan = (x: number, y: number) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y)); const g0 = i > 1 ? tan(m0, m) : m, g1 = i < keys.length - 1 ? tan(m, m1) : m; const t2 = t * t, t3 = t2 * t;
      k[q] = (2 * t3 - 3 * t2 + 1) * a[q] + (t3 - 2 * t2 + t) * d * g0 + (-2 * t3 + 3 * t2) * b[q] + (t3 - t2) * d * g1; }
    const lock = this.s > 3.02 || this.s < 2.2; if (lock && !this.locked && this.s > 2.9) { this.kick = 1; sound.click(); } this.locked = lock;
    this.kick = dt >= 1 ? 0 : damp(this.kick, 0, 5, dt);
  }
  private cards = [...document.querySelectorAll<HTMLElement>('.card')]; private card = -2;
  pose(t: number) {
    // phones: one card at a time, changed between poses, always below the frame
    const s0 = this.s, now = s0 < .86 ? -1 : s0 < 1.86 ? 0 : s0 < 2.70 ? 1 : s0 < 3.50 ? 2 : s0 < 4.42 ? 3 : -1; if (now !== this.card) { this.card = now; this.cards.forEach((c, i) => c.classList.toggle('now', i === now)); }
    const u = this.u, k = this.k; if (!u.on) { for (const g of this.tags) if (g.a) { g.a = 0; g.el.style.opacity = g.line.style.opacity = '0'; } return; }
    const h = k.h * W.D, s = 1 - k.h, unit = W.compact ? Math.min(W.vh * .82, W.vw * 1.25) : Math.min(W.vh, W.vw * .66); u.L = k.L * unit * s; u.open = clamp(k.open + this.kick * Math.sin(t * 60) * .012, 0, 1.02); u.cut = clamp(k.cut, 0, 8); u.wet = clamp(1 - Math.abs(k.tilt) / 70, 0, 1); u.yaw = k.yaw * 6.28318;
    const A = (k.axis * Math.PI) / 180; ax.set(Math.cos(A), 0, Math.sin(A)); u.q.setFromAxisAngle(ax, (k.tilt * Math.PI) / 180 + Math.sin(t * .7) * .012);
    const cx = W.vw / 2, cz = W.scroll + W.vh / 2; v.copy(Y).multiplyScalar(k.at * u.L).applyQuaternion(u.q); u.x = cx + (k.x * W.vw - cx) * s - v.x; u.y = h - v.y; u.z = cz + (k.y * W.vh - W.vh / 2) * s - v.z;
    for (const g of this.tags) { const want = !W.compact && this.s > g.from && this.s < g.to ? 1 : 0; if (want !== g.a) { g.a = want; g.el.style.opacity = g.line.style.opacity = String(want); } if (!want) continue;
      g.p(v, u); v.applyQuaternion(u.q).multiplyScalar(u.L); const y = u.y + v.y, sc = W.D / (W.D - y); out.set(cx + (u.x + v.x - cx) * sc, W.vh / 2 + (u.z + v.z - cz) * sc);
      const f = lerp(.6, 1, clamp((W.vw - 360) / 900)), dir = out.x > W.vw * .78 ? -1 : 1, ex = out.x + g.ox * f * dir, ey = out.y + g.oy * f, l = Math.hypot(ex - out.x, ey - out.y), an = Math.atan2(ey - out.y, ex - out.x);
      g.line.style.width = l + 'px'; g.line.style.transform = `translate(${out.x}px,${out.y}px) rotate(${an}rad)`; g.el.style.transform = `translate(${ex}px,${ey}px) translate(${dir < 0 ? '-100%' : '0'},-50%)`; }
  }
}
