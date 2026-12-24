// Shoes, coats, hats, a dachshund and a bicycle: everything that sticks out from under the cloth.
import * as THREE from 'three';
import { BODY_F, BODY_V } from './shaders';
import { M, STEP, UP, type Person } from './crowd';
import { clamp, lerp } from './world';

type C = readonly [number, number, number];
class Batch {
  m0; m1; m2; c; geo = new THREE.InstancedBufferGeometry(); n = 0; mesh: THREE.Mesh;
  constructor(g: THREE.BufferGeometry, private cap: number, mat: THREE.Material) {
    const ng = g.index ? g : g; this.geo.index = ng.index; this.geo.setAttribute('position', ng.attributes.position); this.geo.setAttribute('normal', ng.attributes.normal);
    const at = () => new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.m0 = at(); this.m1 = at(); this.m2 = at(); this.c = at();
    this.geo.setAttribute('iM0', this.m0); this.geo.setAttribute('iM1', this.m1); this.geo.setAttribute('iM2', this.m2); this.geo.setAttribute('iCol', this.c);
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false;
  }
  /** columns X, Y, Z and a position */
  put(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, px: number, py: number, pz: number, col: C, kind: number, shade: number) {
    if (this.n >= this.cap) return; const i = this.n++ * 4, a = this.m0.array as Float32Array, b = this.m1.array as Float32Array, c = this.m2.array as Float32Array, d = this.c.array as Float32Array;
    a[i] = ax; a[i + 1] = bx; a[i + 2] = cx; a[i + 3] = px; b[i] = ay; b[i + 1] = by; b[i + 2] = cy; b[i + 3] = py; c[i] = az; c[i + 1] = bz; c[i + 2] = cz; c[i + 3] = pz;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = kind + clamp(shade, 0, .97);
  }
  done() { this.geo.instanceCount = this.n; for (const a of [this.m0, this.m1, this.m2, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.mesh.visible = this.n > 0; this.n = 0; }
}

function grid(nu: number, nv: number, f: (u: number, v: number, o: number[]) => void) {
  const pos: number[] = [], idx: number[] = [], o = [0, 0, 0];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, o); pos.push(o[0], o[1], o[2]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

// a shoe one unit long, heel at z=-0.5, toe at +0.5
const shoeW = (t: number) => { const k = [[0, .142], [.2, .146], [.42, .126], [.64, .172], [.78, .178], [.9, .165], [1, .14]]; let w = .14; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const s = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); w = lerp(k[i - 1][1], k[i][1], s * s * (3 - 2 * s)); break; } const e = t < .14 ? (.14 - t) / .14 : t > .78 ? (t - .78) / .22 : 0; return w * Math.sqrt(Math.max(0, 1 - e * e)); };
const shoe = () => grid(14, 26, (u, v, o) => { const a = Math.PI * (1 - u), t = (1 - Math.cos(v * Math.PI)) / 2, w = Math.max(shoeW(t), .0004); const top = t < .32 ? .30 : lerp(.30, .13, Math.pow((t - .32) / .68, .7)); const e = Math.pow(Math.abs(Math.cos(a)), .8) * Math.sign(Math.cos(a)); o[0] = e * w * (1 + .10 * (1 - Math.sin(a))); o[1] = Math.pow(Math.max(0, Math.sin(a)), .55) * top * Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 9)); o[2] = t - .5; });
// a coat: shoulders at y=1, hem at y=0
const coat = () => grid(30, 14, (u, v, o) => { const a = u * Math.PI * 2; const prof = [[1.02, .78, 0], [.96, .74, .12], [.88, .70, .4], [.94, .72, .62], [1.0, .70, .80], [.99, .62, .9], [.88, .54, .955], [.62, .46, .99], [.36, .36, 1.02], [.30, .31, 1.06], [.29, .30, 1.09]]; const x = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(x)), f = x - i; const w = lerp(prof[i][0], prof[i + 1][0], f), d = lerp(prof[i][1], prof[i + 1][1], f); const c = Math.cos(a), s = Math.sin(a); const pw = .82; o[0] = Math.sign(c) * Math.pow(Math.abs(c), pw) * w; o[2] = -Math.sign(s) * Math.pow(Math.abs(s), pw) * d; o[1] = lerp(prof[i][2], prof[i + 1][2], f); });

export class People {
  group = new THREE.Group(); private b: Record<string, Batch>; shadows: { x: number; z: number; rx: number; rz: number; yaw: number; s: number; a: number }[] = []; ns = 0;
  private f0 = 0; private f2 = 1; private x = 0; private z = 0; private m = 288; private shade = 0;
  constructor(uniforms: Record<string, THREE.IUniform>) {
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BODY_V, fragmentShader: BODY_F, uniforms, side: THREE.DoubleSide });
    const cap = (() => { const g = new THREE.CapsuleGeometry(1, 1, 4, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y > .5 ? .5 + (y - .5) * .0 + .5 * 0 + (y - .5) * .12 : y < -.5 ? -.5 + (y + .5) * .12 : y); } return g; })();
    const box = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 6, 4, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 - .10 * Math.pow(Math.abs(z * 2), 6)), y, z * (1 - .10 * Math.pow(Math.abs(x * 2), 6))); } g.computeVertexNormals(); return g; })();
    const mk = (g: THREE.BufferGeometry, c: number) => { const b = new Batch(g, c, mat); this.group.add(b.mesh); return b; };
    this.b = {
      shoe: mk(shoe(), 100), cap: mk(cap, 420), ball: mk(new THREE.SphereGeometry(1, 28, 18), 240), coat: mk(coat(), 50), box: mk(box, 40),
      brim: mk(lathe([[0, .62], [.30, .60], [.44, .52], [.52, .30], [.555, .06], [.60, .03], [.86, .0], [1, .05], [1.0, .03], [.86, -.03], [.5, -.03]]), 24),
      beret: mk(lathe([[0, .46], [.035, .46], [.04, .36], [.3, .35], [.72, .28], [.98, .12], [1, .04], [.9, -.04], [.62, -.10]]), 24),
      wheel: mk(new THREE.TorusGeometry(1, .055, 8, 40), 6),
    };
    for (let i = 0; i < 260; i++) this.shadows.push({ x: 0, z: 0, rx: 0, rz: 0, yaw: 0, s: 0, a: 0 });
  }
  begin() { this.ns = 0; }
  end() { for (const k in this.b) this.b[k].done(); }
  private wx(r: number, f: number) { return this.x + (-this.f2 * r + this.f0 * f) * this.m; }   // r: to the walker's left in screen terms, f: ahead
  private wz(r: number, f: number) { return this.z + (this.f0 * r + this.f2 * f) * this.m; }
  blob(x: number, z: number, rx: number, rz: number, yaw: number, a: number, s = .6) { if (this.ns < 260) { const o = this.shadows[this.ns++]; o.x = x; o.z = z; o.rx = rx; o.rz = rz; o.yaw = yaw; o.a = a; o.s = s; } }
  /** capsule between two points given as (left, up, ahead) in metres */
  private tube(r0: number, y0: number, f0: number, r1: number, y1: number, f1: number, rad: number, col: C, kind = 0) {
    const m = this.m, ax = this.wx(r0, f0), ay = y0 * m * UP, az = this.wz(r0, f0), bx = this.wx(r1, f1), by = y1 * m * UP, bz = this.wz(r1, f1);
    let dx = bx - ax, dy = by - ay, dz = bz - az; const L = Math.hypot(dx, dy, dz) || 1; const R = rad * m; dx /= L; dy /= L; dz /= L;
    let ux = -dz, uz = dx; const ul = Math.hypot(ux, uz); if (ul < .01) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; } const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux;
    this.b.cap.put(ux * R, 0, uz * R, dx * L, dy * L, dz * L, vx * R, vy * R, vz * R, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, col, kind, this.shade);
  }
  /** shape scaled in metres, turned with the walker plus yaw, then pitched */
  private solid(b: Batch, r: number, y: number, f: number, sx: number, sy: number, sz: number, col: C, kind = 0, yaw = 0, pitch = 0) {
    const m = this.m, c = Math.cos(yaw), s = Math.sin(yaw), F0 = this.f0 * c + this.f2 * s, F2 = this.f2 * c - this.f0 * s, cp = Math.cos(pitch), sp = Math.sin(pitch);
    b.put(-F2 * sx * m, 0, F0 * sx * m, -F0 * sp * sy * m, cp * sy * m, -F2 * sp * sy * m, F0 * cp * sz * m, sp * sz * m, F2 * cp * sz * m, this.wx(r, f), y * m * UP, this.wz(r, f), col, kind, this.shade);
  }
  draw(a: Person, under: number, sun: number) {
    const k = a.h; this.m = M() * k; this.x = a.x; this.z = a.z; this.f0 = Math.sin(a.head); this.f2 = Math.cos(a.head); this.shade = under * .55;
    const st = STEP * (a.child ? .62 : 1) / k * a.gait; const B = this.b, w = a.build;
    for (let s = 0; s < 2; s++) {
      const p = (a.phase + s * .5) % 1, side = s ? 1 : -1, off = .085; let f: number, lift = 0, pitch = 0;
      if (p < .6) { f = lerp(.6, -.6, p / .6) * st; pitch = p > .5 ? -(p - .5) * 5 * a.gait : 0; if (p > .5) lift = (p - .5) * .5 * a.gait; }
      else { const q = (p - .6) / .4, e = q * q * (3 - 2 * q); f = lerp(-.6, .6, e) * st; lift = (Math.sin(q * Math.PI) * .10 + (1 - q) * .05) * a.gait; pitch = lerp(-.5, .28, q) * a.gait; }
      this.solid(B.shoe, side * off * w, lift + .005, f + .055, .40, .36, .31, a.shoe, 1, side * -.10, pitch);
      this.tube(side * off * w, .10 + lift, f - .02, side * .085, .56, f * .55, .062, a.legs); this.tube(side * .085, .52, f * .55, side * .08, .94, .0, .082, a.legs);
      this.blob(this.wx(side * off, f + .05), this.wz(side * off, f + .05), .095 * this.m, .20 * this.m, a.head, .52 * (1 - lift * 5), .42);
    }
    const sw = Math.sin(a.phase * 6.2832) * a.gait, bob = Math.abs(Math.cos(a.phase * 6.2832)) * .02 * a.gait;
    const long = a.build > 1; const hem = long ? .50 : .72;
    this.solid(B.coat, 0, hem + bob, .0, .235 * w, (1.46 - hem) * UP, .215 * w, a.coat, 0, sw * -.10);
    this.blob(this.x + (sun ? .10 : .06) * this.m, this.z + .08 * this.m, .30 * this.m, .26 * this.m, a.head, .34, .75);
    const low = sun * (1 - under); if (low > .03) this.blob(this.x + .50 * low * this.m, this.z + .40 * low * this.m, .19 * this.m, .60 * this.m, Math.atan2(.78, .62), .46 * low, .5);
    // arms: right hand up on the shaft, left hand swinging or carrying
    const lo = clamp((a.shut - .5) * 2), hy = lerp(1.18, .84, lo), hf = lerp(.20, .02, lo), hr = lerp(-.10, -.30, lo);
    this.tube(-.215 * w, 1.37, 0, lerp(-.27, -.27, lo), lerp(1.12, 1.10, lo), lerp(.05, -.03, lo), .052, a.coat); this.tube(lerp(-.27, -.27, lo), lerp(1.12, 1.10, lo), lerp(.05, -.03, lo), hr, hy, hf + (lo > .5 ? -sw * .16 : 0), .045, a.coat);
    this.solid(B.ball, hr, hy, hf + (lo > .5 ? -sw * .16 : 0) + .02, .042, .045, .055, [1, 1, 1], 3);
    const c = a.carry, sf = c ? .04 : sw * .22;
    this.tube(.215 * w, 1.37, 0, .27, 1.10, sf * .4, .052, a.coat); this.tube(.27, 1.10, sf * .4, .28, .85, sf + .04, .045, a.coat); this.solid(B.ball, .28, .83, sf + .06, .042, .05, .055, [1, 1, 1], 3);
    // head
    const nod = a.look * -1.22 + (a.child ? 0 : 0); const hx = .02 - a.look * .05;
    this.tube(0, 1.42, 0, 0, 1.56, .015, .055, [1, .95, .9], 3);
    if (a.child && a.look > .02) { this.solid(B.ball, 0, 1.64, hx, .098, .115, .11, a.hair, 7, 0, -nod); this.solid(B.ball, 0, 1.64 + .10, hx + .028, .016, .018, .02, [1.18, 1.18, 1.18], 3); }
    else {
      this.solid(B.ball, 0, 1.64, .015, .088, .118, .108, a.hair, a.bald ? 4 : 2, sw * -.04);
      if (a.long && !a.bald) { this.solid(B.ball, 0, 1.55, -.05, .098, .16, .085, a.hair, 2); if (a.stick) this.solid(B.ball, 0, 1.73, -.075, .045, .045, .045, a.hair, 2); }
      this.solid(B.ball, 0, 1.63, .128, .016, .026, .022, [1, 1, 1], 3);
      if (!a.bald) { if (a.hat === 1) this.solid(B.brim, 0, 1.735, .01, .165, .16, .185, a.hatC, 5); if (a.hat === 2) this.solid(B.beret, .022, 1.775, -.012, .118, .11, .124, a.hatC, 5, .2, .06); if (a.hat === 3) { this.solid(B.ball, 0, 1.70, -.005, .097, .108, .120, a.hatC, 0); this.solid(B.ball, 0, 1.70, .108, .072, .012, .06, a.hatC, 0); } }
    }
    if (c === 1) { this.solid(B.box, .33, .52, .06, .11, .30, .38, [.20, .20, .19], 9); this.tube(.29, .68, -.06, .28, .83, .05, .010, [.15, .13, .11], 9); this.tube(.29, .68, .18, .28, .83, .08, .010, [.15, .13, .11], 9); this.shadeBlob(.33, .06, .10, .24); }
    if (c === 4) { this.solid(B.box, .33, .55, .04, .15, .28, .30, [.44, .41, .36], 9); for (let i = 0; i < 2; i++) this.tube(.31 + i * .05, .55, .0, .34 + i * .055, 1.02, .15 + i * .05, .030, [.52, .33, .16], 0); this.shadeBlob(.33, .05, .11, .2); }
    if (c === 2) this.dog(a, sw);
    if (c === 3) this.bike(a);
  }
  private shadeBlob(r: number, f: number, rx: number, rz: number) { this.blob(this.wx(r, f), this.wz(r, f), rx * this.m, rz * this.m, Math.atan2(this.f0, this.f2), .42, .5); }
  private dog(a: Person, sw: number) {
    // a small white terrier with brown ears, on a short lead
    const B = this.b, c: C = [.50, .48, .44], d: C = [.17, .075, .03]; const k = .84, r = .46, f = .34, t = a.phase * 18.85; const g = Math.max(a.gait, .15);
    const S = (dr: number, y: number, df: number, x: number, h: number, l: number, col: C, kind = 8, yaw = 0) => this.solid(B.ball, r + dr * k, y * k, f + df * k, x * k, h * k, l * k, col, kind, yaw);
    const wag = Math.sin(t * 1.7) * .07, sn = Math.sin(t * .5) * .012 * g, look = Math.sin(a.lead + a.phase * 6.28) * .25;
    S(sn, .26, .10, .092, .10, .13, c); S(0, .26, -.04, .083, .092, .17, c); S(-sn, .26, -.18, .092, .10, .11, c); S(-sn, .285, -.13, .066, .085, .085, d);
    S(sn * 2, .36, .27, .070, .075, .082, c, 8, look); S(sn * 2 + look * .10, .33, .37, .036, .036, .062, c, 8, look); S(sn * 2 + look * .15, .345, .432, .016, .016, .013, [.012, .012, .012], 6);
    for (const s of [-1, 1]) { S(s * .062 + sn * 2, .385, .245, .030, .035, .052, d, 8, s * -.5); for (const e of [0, 1]) { const q = Math.sin(t + (e ? 0 : 3.14) + (s > 0 ? 0 : 3.14)) * .06 * g; S(s * .068, .05, (e ? .13 : -.21) + q, .026, .05, .036, c); } }
    this.tube(r, .29 * k, f - .25 * k, r + wag, .42 * k, f - .37 * k, .013, c, 8);
    this.tube(r, .36 * k, f + .17 * k, .28, .83, .06, .006, [.05, .05, .055], 9); this.tube(r - .06 * k, .345 * k, f + .185 * k, r + .06 * k, .345 * k, f + .185 * k, .012, [.05, .05, .055], 9);
    this.shadeBlob(r, f, .11, .28); void sw;
  }
  private bike(a: Person) {
    const B = this.b, r = .46, iron: C = [.035, .04, .045], st = Math.sin(a.phase * 6.28) * .03;
    for (const f of [-.50, .56]) { const m = this.m, yaw = f > 0 ? st : 0; const F0 = this.f0 * Math.cos(yaw) + this.f2 * Math.sin(yaw), F2 = this.f2 * Math.cos(yaw) - this.f0 * Math.sin(yaw), R = .33 * m; B.wheel.put(F0 * R, 0, F2 * R, 0, R, 0, -F2 * R * .9, 0, F0 * R * .9, this.wx(r, f), .35 * m, this.wz(r, f), [.02, .02, .022], 6, this.shade); this.shadeBlob(r, f, .06, .36); }
    this.tube(r, .92, .38, r, .35, -.50, .014, iron, 6); this.tube(r, .92, .38, r, .30, .02, .016, iron, 6); this.tube(r, .30, .02, r, .92, -.18, .014, iron, 6); this.tube(r, .98, .40, r, .35, .56, .013, iron, 6);
    this.tube(r - .27, 1.04, .30, r - .10, 1.05, .43, .012, [.45, .46, .47], 6); this.tube(r - .10, 1.05, .43, r + .10, 1.05, .43, .012, [.45, .46, .47], 6); this.tube(r + .10, 1.05, .43, r + .27, 1.04, .30, .012, [.45, .46, .47], 6);
    this.tube(r - .27, 1.04, .32, r - .28, 1.04, .22, .018, [.10, .05, .025], 9); this.tube(r + .27, 1.04, .32, r + .28, 1.04, .22, .018, [.10, .05, .025], 9);
    this.solid(B.ball, r, .98, -.20, .072, .035, .13, [.10, .05, .025], 9); this.solid(B.ball, r, .98, -.10, .034, .03, .09, [.10, .05, .025], 9);
    this.solid(B.box, r, .86, .62, .30, .20, .22, [.30, .20, .11], 9); this.solid(B.box, r, .93, .62, .25, .08, .17, [.05, .035, .025], 9);
    this.solid(B.box, r, .70, .72, .045, .012, .34, [.42, .43, .44], 6);
  }
}
