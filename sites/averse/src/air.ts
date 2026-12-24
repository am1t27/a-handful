// Canvas B: everything between the road and the camera. Transparent, in front of the page.
import * as THREE from 'three';
import { W, weather, clamp } from './world';
import { CANOPIES, WOODS } from './data';
import * as S from './shaders';
import { People } from './people';

export const MAXU = 56;
export type Umb = { x: number; y: number; z: number; L: number; q: THREE.Quaternion; yaw: number; open: number; inv: number; pal: number; wet: number; cut: number; seed: number; wood: number; on: boolean };
const lin = (h: string) => { const c = new THREE.Color(); c.setStyle(h, THREE.LinearSRGBColorSpace); return new THREE.Vector3(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); };
export const SUN = { x: .20, z: .24 };     // how far a shadow slides per unit of height

function canopyGeo() {
  const U = 12, V = 15, pos: number[] = [], g: number[] = [], idx: number[] = [];
  for (let k = 0; k < 8; k++) { const base = pos.length / 3; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { pos.push((i / U) * 2 - 1, .02 + .98 * (j / V), 0); g.push(k); }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = base + j * (U + 1) + i; idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('aG', new THREE.Float32BufferAttribute(g, 1)); b.setIndex(idx); return b;
}
class Tubes { p: number[] = []; n: number[] = []; a: number[] = []; i: number[] = [];
  turned(prof: [number, number, number][], part: number, seg = 14) { for (let s = 1; s < prof.length; s++) { const [r0, y0, t0] = prof[s - 1], [r1, y1, t1] = prof[s]; const base = this.p.length / 3, l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = -(y1 - y0) / l, ny = (r1 - r0) / l; const sg = nr < 0 || (nr === 0 && ny < 0) ? -1 : 1;
    for (let k = 0; k <= seg; k++) { const a = (k / seg) * 6.28318, c = Math.cos(a), d = Math.sin(a); this.p.push(c * r0, y0, d * r0, c * r1, y1, d * r1); this.n.push(c * nr * sg, ny * sg, d * nr * sg, c * nr * sg, ny * sg, d * nr * sg); this.a.push(part, 0, t0, a, part, 0, t1, a); }
    for (let k = 0; k < seg; k++) { const q = base + k * 2; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  link(part: number, steps: number, seg = 6) { for (let r = 0; r < 8; r++) { const base = this.p.length / 3; for (let s = 0; s <= steps; s++) for (let k = 0; k <= seg; k++) { this.p.push(0, 0, 0); this.n.push(0, 1, 0); this.a.push(part, r, s / steps, (k / seg) * 6.28318); }
    for (let s = 0; s < steps; s++) for (let k = 0; k < seg; k++) { const q = base + s * (seg + 1) + k; this.i.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); } } }
  sweep(part: number, path: (d: number) => [number, number, number], stops: number[], seg: number, len: number) { const base = this.p.length / 3, end = stops[stops.length - 1]; stops.forEach((d) => { const [x, y, r] = path(d), a1 = path(Math.min(end, d + .003)), a0 = path(Math.max(0, d - .003)); const l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1, tx = (a1[0] - a0[0]) / l, ty = (a1[1] - a0[1]) / l, dr = (a0[2] - a1[2]) / l, f = 1 / Math.hypot(1, dr); for (let k = 0; k <= seg; k++) { const a = (k / seg) * 6.28318, c = Math.cos(a), s = Math.sin(a); this.p.push(x - ty * c * r, y + tx * c * r, s * r); this.n.push((-ty * c + tx * dr) * f, (tx * c + ty * dr) * f, s * f); this.a.push(part, 0, len ? d : 0, a); } });
    for (let s = 0; s < stops.length - 1; s++) for (let k = 0; k < seg; k++) { const q = base + s * (seg + 1) + k; this.i.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); } }
  /** a rib is a folded steel channel, open on the side away from the cloth */
  channel(steps: number) { const P = [[-1, -1], [-1, 1], [1, 1], [1, -1], [.56, -1], [.56, .42], [-.56, .42], [-.56, -1]]; for (let r = 0; r < 8; r++) P.forEach((a, i) => { const b = P[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; const base = this.p.length / 3; for (let s = 0; s <= steps; s++) for (const q of [a, b]) { this.p.push(q[0], q[1], 0); this.n.push(nx, ny, 0); this.a.push(2, r, s / steps, i >= 4 && i < 7 ? 1 : 0); }
    for (let s = 0; s < steps; s++) { const q = base + s * 2; this.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(this.a, 4)); g.setIndex(this.i); return g; } }

export const HOOK_R = .098, HOOK_Y = -1.60;
const S1 = 1.62, ARC = Math.PI * HOOK_R * 1.04, TAIL = .050, STICK = S1 + ARC + TAIL;
/** the stick from the crown to the nose of the crook, d along its length: x, y, radius. One piece, swelling slowly towards the hand. */
export function crook(d: number): [number, number, number] {
  const k = clamp((d - .55) / 1.05), nose = .0205, e = clamp((d - (STICK - nose)) / nose), r = (.0118 + .0092 * k * k * (3 - 2 * k)) * Math.sqrt(Math.max(0, 1 - e * e));
  if (d < S1) return [0, -d, r]; d -= S1; if (d < ARC) { const a = d / HOOK_R; return [HOOK_R * (1 - Math.cos(a)), -S1 - HOOK_R * Math.sin(a) * 1.05, r]; }
  d -= ARC; const a = Math.PI * 1.04; return [HOOK_R * (1 - Math.cos(a)) - d * .12, -S1 - HOOK_R * Math.sin(a) * 1.05 + d, r];
}
const STOPS = (() => { const o: number[] = []; for (let i = 0; i <= 22; i++) o.push((i / 22) * S1); for (let i = 1; i <= 44; i++) o.push(S1 + (i / 44) * ARC); for (let i = 1; i <= 3; i++) o.push(S1 + ARC + (i / 3) * (TAIL - .0205)); for (let i = 1; i <= 9; i++) o.push(STICK - .0205 + .0205 * Math.sin((i / 9) * Math.PI / 2)); return o; })();

export class Air {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); private cam = new THREE.Camera(); private P = new THREE.PerspectiveCamera(); vp = new THREE.Matrix4(); private v = new THREE.Matrix4();
  u: Record<string, THREE.IUniform>; umb: Umb[] = []; n = 0; people: People;
  private A; private Q; private B; private C; private geos: THREE.InstancedBufferGeometry[] = []; private frameGeo; private shadeGeos: THREE.InstancedBufferGeometry[]; private sh; private st; private shGeo; private can: THREE.Vector4[]; private pU;
  private rain; private splash; private fl; private flV; private flGeo; private ri; private riGeo; maxDpr = 1.6;
  drops = { n: 0, p: new Float32Array(420 * 4), v: new Float32Array(420 * 4) }; rings = { i: 0, p: new Float32Array(220 * 4) };

  constructor(host: HTMLElement, rainN: number) {
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor(0, 0); host.append(r.domElement);
    const uv = (value: any) => ({ value }); const pad = <T,>(a: T[], n: number, f: () => T) => { while (a.length < n) a.push(f()); return a; }; const V3 = () => new THREE.Vector3();
    this.can = Array.from({ length: 48 }, () => new THREE.Vector4());
    this.u = { uVP: uv(this.vp), uCam: uv(new THREE.Vector3()), uT: uv(0), uU: uv(1), uSun: uv(0), uWet: uv(1), uRain: uv(1), uDpr: uv(1), uSunS: uv(new THREE.Vector2(SUN.x, SUN.z)),
      uPA: uv(pad(CANOPIES.map((c) => lin(c.a)), 8, V3)), uPB: uv(pad(CANOPIES.map((c) => lin(c.b)), 8, V3)), uPat: uv([...CANOPIES.map((c) => c.pattern), 0, 0]),
      uWD: uv(pad(WOODS.map((w) => lin(w.dark)), 4, V3)), uWL: uv(pad(WOODS.map((w) => lin(w.light)), 4, V3)) };
    const at = () => new THREE.InstancedBufferAttribute(new Float32Array(MAXU * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.A = at(); this.Q = at(); this.B = at(); this.C = at();
    const mat = (v: string, f: string, x = {}, u = this.u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: u, side: THREE.DoubleSide, ...x });
    const pre = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => { const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setAttribute('iA', this.A); ig.setAttribute('iQ', this.Q); ig.setAttribute('iB', this.B); ig.setAttribute('iC', this.C); const o = new THREE.Mesh(ig, m); o.frustumCulled = false; o.renderOrder = order; this.scene.add(o); return ig; };
    this.geos.push(inst(canopyGeo(), mat(S.CANOPY_V, S.CANOPY_F), 2));
    const tips = new Tubes(); tips.link(1, 1); tips.turned([[.058, -.006, -1], [.052, .006, -1], [.022, .016, -1]], 0, 20); tips.turned([[.024, .010, 0], [.022, .024, 0], [.0135, .028, 0], [.0125, .105, 0], [.009, .118, 0], [.0005, .121, 0]], 0);
    tips.sweep(5, crook, STOPS, 18, 1);
    const mm = mat(S.METAL_V, S.METAL_F), tg = tips.geo(); this.geos.push(inst(tg, mm, 4));
    const fr = new Tubes(); fr.channel(26); fr.link(3, 2, 6);
    fr.turned([[.016, .058, 1], [.030, .054, 1], [.034, .044, 1], [.050, .040, 1], [.052, .012, 1], [.050, -.004, 1], [.030, -.010, 1], [.022, -.050, 1], [.024, -.105, 1], [.034, -.112, 1], [.034, -.128, 1], [.016, -.132, 1]], 4, 20);
    fr.turned([[.014, -.020, 1], [.044, -.022, 1], [.048, -.034, 1], [.044, -.046, 1], [.014, -.050, 1]], 0, 20);
    fr.sweep(0, (t) => [.011 + .013 * t, -.572 + .056 * t, .0055], [0, .25, .5, .75, 1], 8, 0);
    const fg = fr.geo(); this.frameGeo = inst(fg, mm, 3);
    // the bare frame still throws a shadow: the same parts pressed flat on the road, thickened to stand in for blur
    const ms = mat(S.METAL_V.replace('void main(){', '#define SHADOW\nvoid main(){'), S.FRAME_SHADOW_F, { transparent: false, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.shadeGeos = [inst(fg, ms, 1), inst(tg, ms, 1)];
    this.people = new People(this.u); this.people.group.traverse((o) => (o.renderOrder = 4)); this.scene.add(this.people.group);
    const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
    const iq = (attrs: Record<string, THREE.InstancedBufferAttribute>, m: THREE.Material, order: number, src: THREE.BufferGeometry = quad) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; g.setAttribute('position', src.attributes.position); for (const k in attrs) g.setAttribute(k, attrs[k]); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; this.scene.add(o); return { g, o }; };
    const dyn = (a: Float32Array) => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage);
    this.sh = dyn(new Float32Array(330 * 4)); this.st = dyn(new Float32Array(330 * 4));
    this.shGeo = iq({ iS: this.sh, iT: this.st }, mat(S.SHADOW_V, S.SHADOW_F, { ...pre, transparent: false, depthTest: false }), 0).g;
    this.pU = { ...this.u, uCan: uv(this.can), uNCan: uv(0), uView: uv(new THREE.Vector4()), uDryR: uv(new THREE.Vector4(-1, -2, 0, 0)), uWind: uv(new THREE.Vector2()), uTop: uv(1800) };
    const seeds = new Float32Array(rainN * 2); let s = 11; const rr = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < rainN; i++) { seeds[i * 2] = (i + .5) / rainN; seeds[i * 2 + 1] = rr(); }
    const sa = new THREE.InstancedBufferAttribute(seeds, 2); const sq = new THREE.BufferGeometry(); sq.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); sq.setIndex([0, 1, 2, 0, 2, 3]);
    const a = iq({ aS: sa }, mat(S.RAIN_V, S.RAIN_F, { ...pre, depthTest: false }, this.pU), 9, sq); a.g.instanceCount = rainN; this.rain = a.o;
    const b = iq({ aS: sa }, mat(S.SPLASH_V, S.SPLASH_F, pre, this.pU), 7); b.g.instanceCount = rainN; this.splash = b.o;
    this.fl = dyn(this.drops.p); this.flV = dyn(this.drops.v); this.flGeo = iq({ iP: this.fl, iV: this.flV }, mat(S.FLING_V, S.FLING_F, pre), 8).g;
    for (let i = 0; i < 220; i++) this.rings.p[i * 4 + 3] = 1; this.ri = dyn(this.rings.p); this.riGeo = iq({ iP: this.ri }, mat(S.RING_V, S.RING_F, { ...pre, transparent: false, depthTest: false }), 1).g; this.riGeo.instanceCount = 220;
    for (let i = 0; i < MAXU; i++) this.umb.push({ x: 0, y: 0, z: 0, L: 1, q: new THREE.Quaternion(), yaw: 0, open: 1, inv: 0, pal: 0, wet: 1, cut: 0, seed: i * .137 % 1, wood: 0, on: false });
  }
  resize() { const d = Math.min(this.maxDpr, devicePixelRatio || 1); this.r.setPixelRatio(d); this.r.setSize(W.vw, W.vh); this.u.uDpr.value = d; this.P.aspect = W.vw / W.vh; this.P.fov = (2 * Math.atan(W.vh / 2 / W.D) * 180) / Math.PI; this.P.near = W.D * .04; this.P.far = W.D * 1.3; this.P.updateProjectionMatrix(); }
  setDpr(v: number) { this.maxDpr = v; this.resize(); }
  ring(x: number, z: number, size: number) { const i = this.rings.i; this.rings.i = (i + 1) % 220; const p = this.rings.p; p[i * 4] = x; p[i * 4 + 1] = z; p[i * 4 + 2] = size; p[i * 4 + 3] = 0; }
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number) { if (this.drops.n >= 420) return; const i = this.drops.n++ * 4, p = this.drops.p, v = this.drops.v; p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = size; v[i] = vx; v[i + 1] = vy; v[i + 2] = vz; v[i + 3] = .9; }
  private tick(dt: number) {
    const { p, v } = this.drops, g = -2300 * W.U; let i = 0;
    while (i < this.drops.n) { const k = i * 4; v[k + 1] += g * dt; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
      if (p[k + 1] <= 0) { this.ring(p[k], p[k + 2], (12 + p[k + 3] * 4.5) * Math.max(.7, W.U)); const l = --this.drops.n * 4; for (let c = 0; c < 4; c++) { p[k + c] = p[l + c]; v[k + c] = v[l + c]; } } else i++; }
    const q = this.rings.p; for (let j = 0; j < 220; j++) if (q[j * 4 + 3] < 1) q[j * 4 + 3] = Math.min(1, q[j * 4 + 3] + dt * 1.7);
  }
  /** A portrait of the real umbrella for the ticket: the canopy from above, or the stick laid flat with its crook to the right. */
  portrait(what: 'canopy' | 'stick', pal: number, wood: number, w: number, h: number, L: number, ox: number, oy: number): HTMLCanvasElement {
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), a = this.A.array as Float32Array, q = this.Q.array as Float32Array, b = this.B.array as Float32Array, c = this.C.array as Float32Array, save = [a, q, b, c].map((x) => x.slice(0, 4));
    a.set([0, L, 0, L]); q.set([0, 0, 0, 1]); if (what === 'stick') { const r = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0))); q.set([r.x, r.y, r.z, r.w]); }
    b.set([.22, 1, 0, pal]); c.set([1, 0, .37, wood]); if (what === 'stick') b[0] = 0;
    // a flat view from straight above, one unit to the pixel
    const vp = this.vp.clone(), cam = this.u.uCam.value.clone(), keep = { t: this.u.uT.value, U: this.u.uU.value, s: this.u.uSun.value, wet: this.u.uWet.value, r: this.u.uRain.value };
    this.vp.set(2 / w, 0, 0, (2 * ox) / w - 1, 0, 0, -2 / h, 1 - (2 * oy) / h, 0, -1 / 4000, 0, .5, 0, 0, 0, 1); this.u.uCam.value.set(0, 6000, 0); Object.assign(this.u.uT, { value: 3.1 }); this.u.uU.value = 1.7; this.u.uSun.value = 0; this.u.uWet.value = 1; this.u.uRain.value = .8;
    const vis = this.scene.children.map((o) => o.visible); this.scene.children.forEach((o) => { const g = (o as THREE.Mesh).geometry; o.visible = g === this.geos[1] || (what === 'canopy' && g === this.geos[0]); });
    const n = this.geos.map((g) => g.instanceCount); for (const g of this.geos) g.instanceCount = 1; for (const x of [this.A, this.Q, this.B, this.C]) x.needsUpdate = true;
    this.r.setRenderTarget(rt); this.r.clear(); this.r.render(this.scene, this.cam); const px = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(rt, 0, 0, w, h, px); this.r.setRenderTarget(null); rt.dispose();
    this.scene.children.forEach((o, i) => (o.visible = vis[i])); this.geos.forEach((g, i) => (g.instanceCount = n[i])); [a, q, b, c].forEach((x, i) => x.set(save[i])); this.vp.copy(vp); this.u.uCam.value.copy(cam); this.u.uT.value = keep.t; this.u.uU.value = keep.U; this.u.uSun.value = keep.s; this.u.uWet.value = keep.wet; this.u.uRain.value = keep.r;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!, im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, j = (y * w + x) * 4, al = px[i + 3]; if (!al) continue; const k = 255 / al; im.data[j] = px[i] * k; im.data[j + 1] = px[i + 1] * k; im.data[j + 2] = px[i + 2] * k; im.data[j + 3] = al; } g.putImageData(im, 0, 0); return cv;
  }
  /** project a world point to window pixels */
  toScreen(x: number, y: number, z: number, out: THREE.Vector2) { const s = W.D / (W.D - y); return out.set(W.vw / 2 + (x - W.vw / 2) * s, W.vh / 2 + (z - W.scroll - W.vh / 2) * s); }

  draw(t: number, dt: number, framed: number, porch: [number, number] | null) {
    const cx = W.vw / 2, cz = W.scroll + W.vh / 2; this.tick(dt);
    // looking straight down: x right, document y down the screen
    this.v.set(1, 0, 0, -cx, 0, 0, -1, cz, 0, 1, 0, -W.D, 0, 0, 0, 1); this.vp.multiplyMatrices(this.P.projectionMatrix, this.v);
    this.u.uCam.value.set(cx, W.D, cz); this.u.uT.value = t; this.u.uU.value = W.U; this.u.uSun.value = weather.sun; this.u.uWet.value = weather.wet; this.u.uRain.value = weather.rain;
    const a = this.A.array as Float32Array, q = this.Q.array as Float32Array, b = this.B.array as Float32Array, c = this.C.array as Float32Array, sh = this.sh.array as Float32Array, st = this.st.array as Float32Array; let n = 0, s = 0, nc = 0, fr = 0;
    for (let i = 0; i < this.umb.length; i++) { const u = this.umb[i]; if (!u.on) continue; if (i < framed) fr = n + 1; const k = n++ * 4;
      a[k] = u.x; a[k + 1] = u.y; a[k + 2] = u.z; a[k + 3] = u.L; q[k] = u.q.x; q[k + 1] = u.q.y; q[k + 2] = u.q.z; q[k + 3] = u.q.w; b[k] = u.yaw; b[k + 1] = u.open; b[k + 2] = u.inv; b[k + 3] = u.pal; c[k] = u.wet; c[k + 1] = u.cut; c[k + 2] = u.seed; c[k + 3] = u.wood;
      const R = u.L * (.10 + .77 * u.open), hy = Math.max(0, u.y - u.L * .3), up = 1 - 2 * (u.q.x * u.q.x + u.q.z * u.q.z), low = clamp(hy / (420 * W.U)); const j = s++ * 4; const sq = Math.max(.35, Math.abs(up));
      sh[j] = u.x + hy * SUN.x; sh[j + 1] = u.z + hy * SUN.z; sh[j + 2] = R * sq; sh[j + 3] = R; st[j] = u.yaw; st[j + 1] = .05 + .17 * low; st[j + 2] = (.60 - .12 * low) * clamp(1 - u.cut / 9) * (1 - .45 * clamp(u.inv)) * clamp(u.open * 2, .5, 1); st[j + 3] = 0;
      if (u.open > .4 && nc < 48 && up > .3) this.can[nc++].set(u.x, u.y, u.z, u.L * .86 * u.open); }
    const pe = this.people; for (let i = 0; i < pe.ns && s < 330; i++) { const o = pe.shadows[i], j = s++ * 4; sh[j] = o.x; sh[j + 1] = o.z; sh[j + 2] = o.rx; sh[j + 3] = o.rz; st[j] = o.yaw; st[j + 1] = o.s; st[j + 2] = o.a; st[j + 3] = 1; }
    for (const g of this.geos) g.instanceCount = n; this.frameGeo.instanceCount = fr; for (const g of this.shadeGeos) g.instanceCount = fr; this.shGeo.instanceCount = s; this.flGeo.instanceCount = this.drops.n;
    for (const x of [this.A, this.Q, this.B, this.C, this.sh, this.st, this.fl, this.flV, this.ri]) x.needsUpdate = true;
    const pu = this.pU; pu.uNCan.value = nc; const mg = 60 * W.U; pu.uView.value.set(-mg, W.scroll - mg, W.vw + mg * 2, W.vh + mg * 2); pu.uTop.value = W.D * .70; pu.uWind.value.set(250 * W.U, 120 * W.U); if (porch) pu.uDryR.value.set(porch[0], porch[1], 0, 0);
    this.rain.visible = this.splash.visible = weather.rain > .01;
    this.r.render(this.scene, this.cam);
  }
}
