// The one that lost an argument with the wind. Hold to push it back through the point where it wants to stay wrong.
import * as THREE from 'three';
import type { Air, Umb } from './air';
import { W, clamp, damp, lerp, rnd, smooth } from './world';
import { rain as sound } from './sound';

const ax = new THREE.Vector3(), q0 = new THREE.Quaternion(), v = new THREE.Vector3();
export class Wreck {
  x = 0; z = 0; push = 0; pressed = false; mended = false; private inv = 1; private vel = 0; private stand = 0; onpush = (_: number) => {}; onstate = (_: boolean) => {};
  constructor(public u: Umb, public air: Air) { u.on = false; u.pal = 0; u.seed = .83; u.wood = 1; }
  at(x: number, z: number) { this.x = x; this.z = z; }
  size() { return Math.min(265 * W.U, W.vw * .27); }
  press(on: boolean) { this.pressed = on; }
  /** straight to the other state, for keys and for reduced motion */
  snap(instant = false) { this.mended = !this.mended; this.push = 0; this.pressed = false; if (instant) { this.inv = this.mended ? 0 : 1; this.stand = this.mended ? 1 : 0; this.vel = 0; } else this.burst(); this.onpush(0); this.onstate(this.mended); }
  private burst() {
    const u = this.u; sound.snap(); this.vel = this.mended ? -9 : 9; const n = 90;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = u.L * (.5 + rnd() * .4), s = (420 + rnd() * 620) * W.U; this.air.drop(u.x + Math.cos(a) * r, u.y + rnd() * 60 * W.U, u.z + Math.sin(a) * r, Math.cos(a) * s, (260 + rnd() * 520) * W.U, Math.sin(a) * s, (1.6 + rnd() * 3) * Math.max(.7, W.U)); }
  }
  step(dt: number, t: number) {
    const u = this.u; u.on = !!this.z && this.z > W.scroll - W.vh * .7 && this.z < W.scroll + W.vh * 1.7; if (!u.on) { this.pressed = false; return; }
    if (this.pressed) { this.push += dt / 1.35; if (this.push >= 1) this.snap(); } else this.push = damp(this.push, 0, 7, dt); this.onpush(this.push);
    const goal = this.mended ? 0 : 1 - .30 * smooth(0, 1, this.push);
    if (dt < 1) { this.vel += ((goal - this.inv) * 240 - this.vel * 15) * dt; this.inv = clamp(this.inv + this.vel * dt, -.07, 1.12); }
    this.stand = damp(this.stand, this.mended ? 1 : 0, 3.2, dt); void t;
  }
  pose(t: number) {
    const u = this.u; if (!u.on) return; const s = this.stand, gust = (1 - s) * (.6 + .4 * Math.sin(t * .9) * Math.sin(t * 2.3)), shake = this.pressed ? this.push * .02 : 0;
    u.L = this.size(); u.open = 1; u.inv = this.inv; u.cut = 0; u.wet = 1; u.yaw = .5 + s * .5 + Math.sin(t * .8) * .05 * gust;
    ax.set(-.42, 0, -.90).normalize(); u.q.setFromAxisAngle(ax, lerp(.84, .15, s) + Math.sin(t * 2.1) * .035 * gust + Math.sin(t * 70) * shake); q0.setFromAxisAngle(v.set(0, 1, 0), 0); u.q.multiply(q0);
    u.x = this.x; u.z = this.z; u.y = u.L * lerp(.62, .66, s) + Math.abs(this.vel) * 2;
  }
}
