import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bell, onBell } from '../store.ts';
import { view } from '../view.ts';
import { ring } from '../ring.ts';
import { clapper, flightAt, flightWide } from '../clapper.ts';
import type { Pose } from '../pose.ts';
import { LatheBell } from './lathe.ts';
import { makeBronze, bronzeUniforms } from './bronze.ts';
import { makeEnvironment } from './env.ts';
import { makeWall } from './wall.ts';
import { Mould, oakMaterial } from './mould.ts';
import { GUDGEON, Tower, stockScale } from './tower.ts';
import { Inscription, bandOf } from './inscription.ts';

export interface Live { time: number; angles: Float32Array; still: boolean }

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(20, 1, 0.5, 60);
  /** Tilts about the middle of the bell; `swing` turns about the gudgeons. */
  private tilt = new THREE.Group(); private swing = new THREE.Group();
  readonly lathe = new LatheBell(168); private far = new LatheBell(48, 2);
  readonly u = bronzeUniforms(); private uSmall = bronzeUniforms();
  readonly bronze: THREE.Mesh;
  private flights: { at: THREE.BufferAttribute; was: Float32Array }[] = []; private flight = 1;
  private clapperRoot = new THREE.Group(); private shaft: THREE.Mesh; private stock = new THREE.Group();
  readonly iron = new THREE.MeshStandardMaterial({ color: '#39433f', metalness: 0.85, roughness: 0.52 });
  private wall = makeWall(); private mould: Mould; private tower: Tower | null = null;
  readonly words = new Inscription();
  dpr = 1; private dirty = true; private farDirty = true; private last = '';

  constructor(canvas: HTMLCanvasElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.87; r.autoClear = false;
    this.scene.environment = makeEnvironment(r); this.mould = new Mould(this.iron, r);
    this.bronze = new THREE.Mesh(this.lathe.geometry, makeBronze(this.u)); this.bronze.frustumCulled = false;
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 1, 18), this.iron);
    this.swing.add(this.bronze, this.stock, this.clapperRoot, this.shaft); this.tilt.add(this.swing);
    this.scene.add(this.wall.mesh, this.tilt, this.mould.root, this.mould.fire);
    const key = new THREE.DirectionalLight('#fff4e2', 1.6); key.position.set(-3, 3, 6);
    const back = new THREE.DirectionalLight('#dff3e8', 0.9); back.position.set(6, 2, 1); this.scene.add(key, back);
    this.u.uText.value = this.words.texture; this.uSmall.uText.value = this.words.texture;
    onBell(() => { this.dirty = true; });
    if (import.meta.env.DEV) { const g = r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); console.log('WebGL', d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'); }
  }
  async load() {
    const gltf = await new GLTFLoader().loadAsync('./models/parts.glb'), get = (n: string) => gltf.scene.getObjectByName(n)!;
    const oakX = oakMaterial('x', '#97a399', 0.7), oakY = oakMaterial('y', '#97a399', 0.7); oakX.vertexColors = oakY.vertexColors = true;
    const underTruss = (o: THREE.Object3D | null): boolean => !!o && (o.name === 'truss' || underTruss(o.parent));
    gltf.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const s = m.material as THREE.MeshStandardMaterial; if (s.name === 'iron') { s.vertexColors = true; s.envMapIntensity = 1.1; } else m.material = underTruss(m) ? oakY : oakX; m.frustumCulled = false; });
    const parts = { headstock: get('headstock'), truss: get('truss'), beam: get('beam'), clapper: get('clapper') };
    for (const o of Object.values(parts)) { o.removeFromParent(); o.position.set(0, 0, 0); }
    this.stock.add(parts.headstock.clone()); this.clapperRoot.add(parts.clapper.clone());
    parts.clapper.traverse((o) => { const at = (o as THREE.Mesh).geometry?.attributes.position as THREE.BufferAttribute | undefined; if (at) this.flights.push({ at, was: Float32Array.from({ length: at.count * 3 }, (_, i) => at.getComponent(Math.floor(i / 3), i % 3)) }); });
    this.tower = new Tower(this.far.geometry, makeBronze(this.uSmall, true), parts); this.scene.add(this.tower.root);
  }
  /** Draw every chapter once at stamp size, so no shader compiles or buffer uploads happen on the way down. */
  warm(poses: Pose[], live: Live) {
    this.settle(); const [w, h, a, l, sc, cut] = [view.w, view.h, view.axis, view.lip, view.scale, view.cut];
    view.w = 96; view.h = 60; this.setDpr(1); view.axis = 60; view.lip = 48; view.scale = 48; view.cut = 0;
    for (const p of poses) this.render(p, live);
    this.renderer.getContext().finish(); [view.w, view.h, view.axis, view.lip, view.scale, view.cut] = [w, h, a, l, sc, cut];
  }
  resize() { this.setDpr(Math.min(this.dpr === 1 ? devicePixelRatio : this.dpr, devicePixelRatio, 1.5)); }
  setDpr(v: number) { this.dpr = v; this.renderer.setPixelRatio(v); this.renderer.setSize(view.w, view.h, false); this.wall.paint(this.renderer, view.w, view.h, v); this.last = ''; }
  /** Heavy shapes that depend on the outline, built between frames once the visitor has let go. */
  settle() { this.mould.prebuild(bell.profile); if (this.farDirty) { this.far.update(bell.profile); this.farDirty = false; } }

  /** Shifted-lens camera that agrees with `view` on the plane through the axis. */
  private aim(side: number) {
    const c = this.camera, size = Math.max(bell.profile.height, bell.profile.radius * 1.2), d = view.dist * size, s = view.scale, near = d * 0.12, far = d * 3.4, k = near / d;
    const eye = view.eye * bell.profile.height;
    c.position.set(side, eye, d); c.quaternion.identity();
    c.projectionMatrix.makePerspective((-view.axis / s - side) * k, ((view.w - view.axis) / s - side) * k, (view.lip / s - eye) * k, ((view.lip - view.h) / s - eye) * k, near, far, c.coordinateSystem);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  render(pose: Pose, live: Live) {
    const p = bell.profile, u = this.u, r = this.renderer, H = p.height;
    // Nothing moved: leave the last picture up and let the machine rest.
    let key = `${view.axis}|${view.lip}|${view.scale}|${view.cut}|${view.top}|${view.foot}|${ring.energy ? live.time : 0}|${ring.solo}|${clapper.angle}|${bell.text}`;
    for (const k in pose) key += '|' + pose[k as keyof Pose]; if (pose.tower > 0.01) key += live.angles.join(); if (pose.heat > 0 && !live.still) key += live.time;
    if (key === this.last && !this.dirty) return; this.last = key;
    if (this.dirty) {
      this.lathe.update(p); this.mould.invalidate(); this.dirty = false; this.farDirty = true;
      const d = this.wall.profile.image.data as Float32Array; for (let i = 0; i < 64; i++) { const y = ((i + 0.5) / 64) * H; d[i] = y < p.shoulderY ? p.outerAt(y) : p.outerAt(p.shoulderY) * Math.sqrt(Math.max(0, 1 - Math.pow((y - p.shoulderY) / (H - p.shoulderY), 2.4))); } this.wall.profile.needsUpdate = true;
      this.wall.u.uH.value = H;
      const [a, b] = bandOf(p); for (const q of [u, this.uSmall]) { q.uRadius.value = p.radius; q.uHeight.value = H; q.uBand.value.set(a, b); }
    }
    this.words.set(bell.text); u.uTextFit.value = this.uSmall.uTextFit.value = this.words.fit; u.uTextSpan.value = this.uSmall.uTextSpan.value = this.words.span(p);
    u.uTextOn.value = bell.text ? pose.relief : 0; this.uSmall.uTextOn.value = u.uTextOn.value;
    this.aim(pose.side * p.radius);
    u.uRing.value.set(ring.now); u.uAge.value = pose.age; u.uHeat.value = pose.heat; u.uFill.value = pose.fill; u.uTurned.value = pose.turned; u.uTime.value = live.time;
    u.uSolo.value = ring.solo; u.uNodes.value = ring.solo < 0 ? 0 : Math.min(1, ring.amp[ring.solo] * 2.4);

    const ss = stockScale(p), pivot = H + GUDGEON * ss, seat = Math.max(0, Math.min(1, (pose.stock - 0.7) / 0.3)), lift = (1 - seat * seat * (3 - 2 * seat)) * (view.h / view.scale) * 1.3, hung = pose.clap;
    this.tilt.position.set(0, H / 2, 0); this.tilt.rotation.set(pose.tilt * -1.5, 0, 0);
    this.swing.position.set(0, pivot - H / 2, 0); this.swing.rotation.x = pose.tower > 0.5 ? live.angles[5] : 0;
    this.bronze.position.y = -pivot; this.bronze.rotation.y = pose.spin; this.bronze.visible = pose.fill > 0.002; this.bronze.geometry = pose.tower > 0.98 ? this.far.geometry : this.lathe.geometry;
    this.stock.visible = seat > 0.01; this.clapperRoot.visible = this.shaft.visible = hung > 0.02;
    this.stock.position.y = lift - GUDGEON * ss; this.stock.scale.setScalar(ss);
    // The clapper never leaves its bell: it draws up into the crown when a chapter has no use for it.
    const g = clapper, sn = Math.sin(g.angle), cs = Math.cos(g.angle), base = -pivot, len = g.length * hung, ball = g.ball * hung;
    if (g.flight !== this.flight) { this.flight = g.flight; for (const { at, was } of this.flights) { for (let i = 0; i < at.count; i++) { const k = -was[i * 3 + 1], w = flightWide(k, g.flight); at.setXYZ(i, was[i * 3] * w, -flightAt(k, g.flight), was[i * 3 + 2] * w); } at.needsUpdate = true; } }
    this.clapperRoot.position.set(sn * len, base + g.pivotY - cs * len, 0); this.clapperRoot.rotation.z = g.angle; this.clapperRoot.scale.setScalar(Math.max(1e-4, ball));
    const L = Math.max(1e-4, len - ball * 1.6); this.shaft.position.set(sn * L / 2, base + g.pivotY - cs * L / 2, 0); this.shaft.rotation.z = g.angle; this.shaft.scale.set(Math.max(1e-4, ball), L, Math.max(1e-4, ball));

    this.mould.update(p, { core: pose.core, cope: pose.cope, board: pose.board, down: pose.down, up: pose.mould, crack: pose.crack, flow: pose.flow, fill: Math.min(1, pose.fill), heat: pose.heat, time: live.time, still: live.still });
    if (pose.tower > 0.001 && this.farDirty) this.settle();
    this.tower?.update(p, pose.tower, live.angles, g.ball, 0);
    const w = this.wall.u; w.uAxis.value = view.axis; w.uLip.value = view.lip; w.uScale.value = view.scale; w.uShadow.value = pose.shadow; w.uDpr.value = this.dpr; w.uDim.value = pose.mould > 0.9 && pose.split < 0.5 ? Math.min(1, pose.heat * 1.4) * (1 - pose.split * 2) : 0;
    w.uGlow.value = pose.mould > 0.9 ? pose.heat * Math.min(1, pose.fill * 2 + pose.flow * 0.3) : 0; w.uGlowY.value = view.lip - Math.min(1, pose.fill) * 0.5 * H * view.scale;
    r.setScissorTest(false); r.clear();
    const cut = Math.round(view.cut);
    if (cut >= view.w) return;
    if (cut > 0) { r.setScissorTest(true); r.setScissor(cut, view.h - view.foot, view.w - cut, Math.max(0, view.foot - view.top)); }
    r.render(this.scene, this.camera);
  }
}
