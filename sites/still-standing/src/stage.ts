// Renderer. While anything moves it draws one frame with soft, noisy, contact-hardening shadows.
// When everything is still it keeps drawing the same frame with the lamp, the sky and the pixel grid
// jittered, averages the results, fades to that, and then stops drawing altogether.
import {
  AddEquation, BoxGeometry, Color, CustomBlending, DataTexture, DepthTexture, FloatType, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, NearestFilter,
  NoBlending, OneMinusSrcAlphaFactor, OrthographicCamera, PerspectiveCamera, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGBAFormat, Scene, SrcAlphaFactor, ZeroFactor,
  UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, type IUniform, type Texture,
} from 'three';
import { addFrag, copyFrag, depthFrag, depthVert, finishFrag, paperFrag, paperVert, quadVert, tableFrag, tableVert, veilFrag } from './shaders.ts';

export interface Quality { sky: number; taps: number; block: number; lampMap: number; skyMap: number; samples: number; dpr: number; still: number }
export const DESK: Quality = { sky: 6, taps: 11, block: 9, lampMap: 2048, skyMap: 512, samples: 4, dpr: 1.75, still: 64 };
export const PHONE: Quality = { sky: 3, taps: 8, block: 7, lampMap: 1536, skyMap: 384, samples: 4, dpr: 1.5, still: 40 };

const BONE_ROWS = 40; // 64 bones a row

function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Tiling paper: rg is the slope of the surface, b the pulp. */
function grainTexture() {
  const n = 512, h = new Float32Array(n * n), pulp = new Float32Array(n * n), r = mulberry(7);
  for (let i = 0; i < 5200; i++) {
    let x = r() * n, y = r() * n, a = r() * 6.28; const len = 8 + r() * 34, w = 0.25 + r() * 0.6, bend = (r() - 0.5) * 0.12;
    for (let s = 0; s < len; s++) { x += Math.cos(a); y += Math.sin(a); a += bend; const k = ((y | 0) & (n - 1)) * n + ((x | 0) & (n - 1)); h[k] += w; pulp[k] += (w - 0.5) * 0.7; }
  }
  for (let k = 0; k < n * n; k++) { h[k] += r() * 0.9; pulp[k] += (r() - 0.5) * 0.8; }
  const blur = (src: Float32Array) => { const d = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += src[((y + j) & (n - 1)) * n + ((x + i) & (n - 1))] * (i && j ? 1 : i || j ? 2 : 4); d[y * n + x] = s / 16; } return d; };
  const H = blur(h), P = blur(pulp), out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x, dx = H[y * n + ((x + 1) & (n - 1))] - H[y * n + ((x - 1) & (n - 1))], dy = H[((y + 1) & (n - 1)) * n + x] - H[((y - 1) & (n - 1)) * n + x];
    out[k * 4] = 128 + Math.max(-127, Math.min(127, dx * 110)); out[k * 4 + 1] = 128 + Math.max(-127, Math.min(127, dy * 110));
    out[k * 4 + 2] = 128 + Math.max(-127, Math.min(127, P[k] * 150)); out[k * 4 + 3] = 255;
  }
  const t = new DataTexture(out, n, n, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export class Stage {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(26, 1, 0.5, 200);
  shift = new Vector2(); // lens shift in NDC, keeps verticals calm while placing the book off centre
  lamp = new Vector3(3, 2.4, 1); lampTarget = new Vector3(0, 0.1, 0); lampSize = 0.36;
  boneData = new Float32Array(64 * 4 * 4 * BONE_ROWS);
  private boneTex: DataTexture;
  private boneTop = 0; private prevBones = new Float32Array(64 * 4 * 4 * BONE_ROWS); private prevTex: DataTexture;
  /** How much of the last frame a moving frame keeps. */
  memory = 0.87;
  private fresh = 0; private copyMat: RawShaderMaterial; private veil!: RawShaderMaterial; private histPart = 1;
  u: Record<string, IUniform>;
  table: Mesh;
  private lampCam = new PerspectiveCamera(40, 1, 1, 9);
  private skyCam = new OrthographicCamera(-1.55, 1.55, 1.55, -1.55, 0.1, 6);
  private lampRT: WebGLRenderTarget; private skyRT: WebGLRenderTarget;
  private live: WebGLRenderTarget; private hold: WebGLRenderTarget; private acc: WebGLRenderTarget;
  private depthMat: RawShaderMaterial;
  private quad: Mesh; private quadScene = new Scene(); private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private addMat: RawShaderMaterial; private finishMat: RawShaderMaterial;
  private n = 0; private settle = 0; private frame = 0; private changed = true; private quiet = 0;
  private size = new Vector2(1, 1); private rand = mulberry(3);
  dpr = 1; private slow = 0;
  /** Moving frames use this much of the full-size buffer, so changing resolution never reallocates anything. */
  move = 1;
  /** Pixels per CSS pixel to aim for while things move. */
  fine = 1.5;
  private skyDirs: Vector3[] = []; private m = new Matrix4(); private v = new Vector3(); private ax = new Vector3(); private ay = new Vector3();
  drawn = 0; private warmed = false;

  constructor(canvas: HTMLCanvasElement, public q: Quality) {
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }));
    r.outputColorSpace = LinearSRGBColorSpace; // the last pass encodes by hand
    r.autoClear = false; r.info.autoReset = false;
    r.setPixelRatio(1);
    this.boneTex = new DataTexture(this.boneData, 256, BONE_ROWS, RGBAFormat, FloatType);
    this.boneTex.minFilter = this.boneTex.magFilter = NearestFilter; this.boneTex.needsUpdate = true;

    this.prevTex = new DataTexture(this.prevBones, 256, BONE_ROWS, RGBAFormat, FloatType);
    this.prevTex.minFilter = this.prevTex.magFilter = NearestFilter; this.prevTex.needsUpdate = true;

    const depthRT = (w: number, h: number) => {
      const t = new WebGLRenderTarget(w, h, { depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter });
      t.depthTexture = new DepthTexture(w, h, UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = NearestFilter;
      return t;
    };
    const rows = Math.ceil(q.sky / 3);
    this.lampRT = depthRT(q.lampMap, q.lampMap); this.skyRT = depthRT(q.skyMap * 3, q.skyMap * rows);
    const half = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false };
    this.live = new WebGLRenderTarget(4, 4, { ...half, samples: q.samples, depthBuffer: true });
    this.hold = new WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });
    this.acc = new WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });

    for (let i = 0; i < q.sky; i++) this.skyDirs.push(new Vector3());
    this.u = {
      bones: { value: this.boneTex }, lampMap: { value: this.lampRT.depthTexture }, skyMap: { value: this.skyRT.depthTexture }, grain: { value: grainTexture() },
      lampView: { value: this.lampCam.matrixWorldInverse }, lampLens: { value: new Vector4() }, lampPos: { value: this.lamp.clone() }, lampAim: { value: new Vector3() },
      lampColor: { value: new Color(1.2, 1.05, 0.88) }, lampSoft: { value: 1 }, skyMat: { value: this.skyDirs.map(() => new Matrix4()) }, skyDir: { value: this.skyDirs },
      fillColor: { value: new Color(0.3, 0.3, 0.42) }, bounceColor: { value: new Color(0.1, 0.1, 0.1) }, frame: { value: 0 }, through: { value: 0.16 },
      tableA: { value: new Color('#c93624') }, tableB: { value: new Color('#c93624') }, glass: { value: 0 }, wipe: { value: 99 }, prevWipe: { value: 99 }, prevBones: { value: this.prevTex }, hist: { value: this.hold.texture }, prevVP: { value: new Matrix4() }, past: { value: new Vector4() }, view: { value: new Vector2(1, 1) }, calm: { value: new Vector4(0, 0, 0, 0) },
    };
    this.depthMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: depthVert, fragmentShader: depthFrag, uniforms: { bones: this.u.bones, frame: this.u.frame, glass: this.u.glass, solid: { value: 0 } }, side: 2, colorWrite: false });
    this.veil = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: depthVert, fragmentShader: veilFrag, uniforms: { bones: this.u.bones, glass: this.u.glass, ink: { value: null }, inked: { value: 0 } }, side: 2, colorWrite: false, transparent: true });
    // The table runs up into walls far away, all one colour, so that no camera ever finds its edge.
    this.table = new Mesh(new BoxGeometry(80, 80, 80).translate(0, 40, 0), new RawShaderMaterial({ side: 2, glslVersion: GLSL3, vertexShader: tableVert, fragmentShader: tableFrag, uniforms: this.u, defines: this.defines() }));
    this.table.frustumCulled = false;
    this.table.renderOrder = 5;
    this.scene.add(this.table);
    this.addMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: quadVert, fragmentShader: addFrag, uniforms: { src: { value: this.live.texture }, weight: { value: 1 }, part: { value: 1 } }, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor });
    this.copyMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: quadVert, fragmentShader: copyFrag, uniforms: { src: { value: this.live.texture } }, depthTest: false, depthWrite: false, blending: NoBlending });
    this.finishMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: quadVert, fragmentShader: finishFrag, uniforms: { live: { value: null }, still: { value: this.acc.texture }, settle: { value: 0 }, frame: { value: 0 }, part: { value: 1 } }, depthTest: false, depthWrite: false, blending: NoBlending });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.addMat); this.quad.frustumCulled = false; this.quadScene.add(this.quad);
  }

  private defines() { return { SKY: this.q.sky, SKYTAPS: 1, SKYROWS: `${Math.ceil(this.q.sky / 3)}.0`, TAPS: this.q.taps, BLOCK: this.q.block }; }

  /** Card and vellum materials that share this stage's light. */
  materials(ink: Texture | null, press?: Texture): RawShaderMaterial[] {
    const uniforms: Record<string, IUniform> = { ...this.u, prevModel: { value: new Matrix4() }, ink: { value: ink }, inked: { value: ink ? 1 : 0 } };
    const defines: Record<string, unknown> = this.defines();
    if (press) { uniforms.press = { value: press }; uniforms.pressed = { value: 1 }; defines.PRESS = 1; }
    const base = { glslVersion: GLSL3, vertexShader: paperVert, fragmentShader: paperFrag, uniforms, defines, side: 2 as const };
    return [new RawShaderMaterial(base), new RawShaderMaterial({ ...base, defines: { ...defines, TAPS: 8, BLOCK: 5 }, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: ZeroFactor }), this.veil];
  }

  allocBones(n: number) { const f = this.boneTop; this.boneTop += n; if (this.boneTop > 64 * BONE_ROWS) throw new Error('bone texture is full'); for (let i = f; i < this.boneTop; i++) this.boneData[i * 16] = this.boneData[i * 16 + 5] = this.boneData[i * 16 + 10] = this.boneData[i * 16 + 15] = 1; return f; }

  resize(w: number, h: number) {
    const cap = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    // On a 1x screen draw a little finer: the paper has detail to spare.
    this.dpr = Math.max(cap, 1.25); this.move = Math.min(1, this.fine / this.dpr);
    this.size.set(w, h); this.apply();
  }
  private apply() {
    const w = Math.round(this.size.x * this.dpr), h = Math.round(this.size.y * this.dpr);
    this.renderer.setSize(w, h, false);
    for (const t of [this.live, this.hold, this.acc]) t.setSize(w, h);
    this.camera.aspect = this.size.x / this.size.y; this.fresh = 0;
    this.touch();
  }

  touch() { this.changed = true; }
  get idle() { return !this.changed && this.settle >= 1 && this.n >= this.q.still; }
  get isMoving() { return this.quiet < 2; }

  private project(jx: number, jy: number) {
    const c = this.camera; c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] += -this.shift.x + jx; c.projectionMatrix.elements[9] += -this.shift.y + jy;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  private shadows(jitter: boolean) {
    const r = this.renderer, lc = this.lampCam, u = this.u;
    lc.position.copy(this.lamp);
    this.v.copy(this.lampTarget).sub(this.lamp); const dist = this.v.length(); this.v.normalize();
    (u.lampAim.value as Vector3).copy(this.v);
    if (jitter) {
      // A point on the lamp's disk, by the golden angle, so any number of frames covers it evenly.
      this.ax.set(0, 1, 0).cross(this.v).normalize(); this.ay.crossVectors(this.v, this.ax);
      const k = this.n, rad = this.lampSize * Math.sqrt(((k * 0.61803398875) % 1 + 0.5 / this.q.still) % 1), t = k * 2.39996323;
      lc.position.addScaledVector(this.ax, rad * Math.cos(t)).addScaledVector(this.ay, rad * Math.sin(t));
    }
    lc.lookAt(this.lampTarget);
    lc.near = Math.max(0.6, dist - 2.6); lc.far = dist + 2.4;
    lc.fov = (Math.atan(1.72 / dist) * 360) / Math.PI; lc.updateProjectionMatrix(); lc.updateMatrixWorld();
    (u.lampLens.value as Vector4).set(Math.tan((lc.fov * Math.PI) / 360), lc.near, lc.far, this.lampSize);
    (u.lampPos.value as Vector3).copy(lc.position);
    u.lampSoft.value = jitter ? 0.12 : 1;

    this.table.visible = false;
    this.scene.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.lampRT); r.clear(true, true, false); r.render(this.scene, lc);

    const n = this.q.sky, sc = this.skyCam;
    for (let k = 0; k < n; k++) {
      // While things move, refresh a third of the sky each frame. Every map keeps the matrix it was drawn with.
      if (!jitter && this.quiet === 0 && this.warmed && k % 3 !== this.frame % 3) continue;
      let z: number, a: number;
      if (jitter) { z = this.rand(); a = this.rand() * 6.2831853; } else { z = (k + 0.62) / n; a = k * 2.39996323 + 0.9; }
      const s = Math.sqrt(Math.max(0, 1 - z * z));
      this.skyDirs[k].set(s * Math.cos(a), z, s * Math.sin(a));
      sc.position.copy(this.skyDirs[k]).multiplyScalar(3).add(this.lampTarget); sc.lookAt(this.lampTarget); sc.updateMatrixWorld();
      const M = (u.skyMat.value as Matrix4[])[k];
      M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
      const t = this.skyRT, S = this.q.skyMap;
      t.viewport.set((k % 3) * S, Math.floor(k / 3) * S, S, S); t.scissor.copy(t.viewport); t.scissorTest = true;
      r.setRenderTarget(t); r.clear(true, true, false); r.render(this.scene, sc);
    }
    this.warmed = !jitter;
    this.scene.overrideMaterial = null;
    this.table.visible = true;
  }

  /** Send a mesh and its print to the GPU before anyone needs to see it. */
  warm(mesh: Mesh, ink: Texture | null) {
    if (ink) this.renderer.initTexture(ink);
    const was = mesh.visible, others = this.scene.children.map((c) => c.visible); this.scene.children.forEach((c) => (c.visible = c === mesh)); mesh.visible = true;
    const t = this.skyRT; t.viewport.set(0, 0, 1, 1); t.scissor.set(0, 0, 1, 1); t.scissorTest = true;
    this.scene.overrideMaterial = this.depthMat; this.renderer.setRenderTarget(t); this.renderer.render(this.scene, this.skyCam); this.scene.overrideMaterial = null;
    // Once more with its real material, so the driver compiles it now and not during someone's first hold.
    const l = this.live; l.viewport.set(0, 0, 8, 8); l.scissor.set(0, 0, 8, 8); l.scissorTest = true; this.renderer.setRenderTarget(l); this.renderer.render(this.scene, this.camera);
    this.scene.children.forEach((c, i) => (c.visible = others[i])); mesh.visible = was; this.warmed = false;
  }

  private blit(mat: RawShaderMaterial, to: WebGLRenderTarget | null) { this.quad.material = mat; this.renderer.setRenderTarget(to); this.renderer.render(this.quadScene, this.quadCam); }

  private drawInto(jitter: boolean) {
    this.boneTex.needsUpdate = true;
    this.frame = (this.frame + 1) % 64;
    this.u.frame.value = this.frame;
    this.shadows(jitter);
    const k = jitter ? 1 : this.move, w = Math.round(this.live.width * k), h = Math.round(this.live.height * k);
    this.live.viewport.set(0, 0, w, h); this.live.scissor.set(0, 0, w, h); this.live.scissorTest = k < 1;
    (this.u.view.value as Vector2).set(w, h);
    (this.u.past.value as Vector4).x = jitter || this.fresh === 0 ? 0 : this.memory;
    this.project(jitter ? ((this.rand() - 0.5) * 2) / w : 0, jitter ? ((this.rand() - 0.5) * 2) / h : 0);
    this.renderer.setRenderTarget(this.live); this.renderer.clear(true, true, false);
    // Depth first, so that each pixel of paper is lit once however many sheets lie behind it.
    this.depthMat.uniforms.solid.value = 1; this.scene.overrideMaterial = this.depthMat; this.table.visible = false;
    this.renderer.render(this.scene, this.camera);
    this.depthMat.uniforms.solid.value = 0; this.scene.overrideMaterial = null; this.table.visible = true;
    this.renderer.render(this.scene, this.camera);
  }

  /** Keep this frame, and where everything stood in it, for the next one to borrow from. */
  private keep() {
    const w = this.live.viewport.z, h = this.live.viewport.w, u = this.u;
    this.hold.viewport.set(0, 0, w, h); this.hold.scissor.set(0, 0, w, h); this.hold.scissorTest = true;
    this.blit(this.copyMat, this.hold); this.histPart = this.move; this.fresh = 1;
    (u.prevVP.value as Matrix4).multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    (u.past.value as Vector4).set(0, w, h, 0); u.prevWipe.value = u.wipe.value;
    this.prevBones.set(this.boneData); this.prevTex.needsUpdate = true;
    for (const c of this.scene.children) { const m = (c as Mesh).material; if (Array.isArray(m)) ((m[0] as RawShaderMaterial).uniforms.prevModel.value as Matrix4).copy(c.matrixWorld); }
  }

  private accumulate() {
    this.drawInto(true);
    this.n++;
    this.addMat.uniforms.src.value = this.live.texture; this.addMat.uniforms.weight.value = 1 / this.n; this.addMat.uniforms.part.value = 1;
    this.blit(this.addMat, this.acc);
  }

  /** Call every animation frame. Returns true if it drew. */
  render(dt: number): boolean {
    this.renderer.info.reset();
    if (this.changed) {
      this.changed = false; this.quiet = 0; this.n = 0; this.settle = 0;
      this.drawInto(false);
      this.finish(this.live.texture, this.move); this.keep();
      this.pace(dt);
      return true;
    }
    this.quiet++;
    if (this.quiet < 3) return false;
    if (this.idle) return false;
    if (this.n < this.q.still) this.accumulate();
    if (this.n >= 14) this.settle = Math.min(1, this.settle + dt / 0.35);
    this.finish(this.hold.texture, this.histPart);
    return true;
  }
  private finish(from: Texture, part = 1) {
    this.finishMat.uniforms.part.value = part;
    this.finishMat.uniforms.live.value = from; this.finishMat.uniforms.settle.value = this.settle;
    this.blit(this.finishMat, null); this.drawn++;
  }

  /** A finished still, straight away. For ?freeze and for the baked fallbacks. */
  still() { this.changed = false; this.n = 0; while (this.n < this.q.still) this.accumulate(); this.settle = 1; this.quiet = 9; this.finish(this.acc.texture); }

  /** Drop the resolution a step if moving frames are slow. */
  private pace(dt: number) {
    if (dt > 0.024 && dt < 0.2) this.slow++; else this.slow = Math.max(0, this.slow - 0.5);
    if (this.slow > 10 && this.move * this.dpr > 0.8) { this.slow = 0; this.move *= 0.86; }
  }

  /** Where a point on the table lands on the page, in CSS pixels. */
  toScreen(p: Vector3, out: Vector2) { this.v.copy(p).project(this.camera); return out.set((this.v.x * 0.5 + 0.5) * this.size.x, (0.5 - this.v.y * 0.5) * this.size.y); }
}
