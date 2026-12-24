import { STRIDE } from '../model/explore.ts';
import type { Lamp } from '../model/util.ts';
import { AGAR_FS, BLUR_FS, BODY_FS, CRAZE_FS, FIELD_FS, FIELD_VS, FULL_VS, OAT_FS, OAT_VS } from './shaders.ts';

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Target = { fb: WebGLFramebuffer; tex: WebGLTexture };
export type Veins = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; count: number };
export type Oats = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; count: number };

export type Frame = {
  cssW: number; cssH: number; dpr: number; scale: number; worldW: number; worldH: number;
  t: number; pulse: number; flow: number; fan: number; pub: number; flood: number; flat: number; paper: number; relief: number; mapR: number;
  swap: number; dry: number; wet: [number, number, number]; dark: number; dose: number; lamps: (Lamp & { on: number })[]; terrain: number; fixed: number; dryBand: [number, number];
  sign: [number, number, number, number] | null; dish: [number, number, number] | null; seed: number; oatDim: number;
  colors: Float32Array;
};

/** One WebGL2 context draws every dish on the page. Each frame is copied to the dish's own 2D canvas. */
export class Organism {
  readonly canvas = document.createElement('canvas');
  private gl: WebGL2RenderingContext;
  private progs: Record<'field' | 'blur' | 'craze' | 'agar' | 'oat' | 'body', Prog>;
  private quad: WebGLVertexArrayObject; private quadBuf: WebGLBuffer;
  private fw = 0; private fh = 0; private field!: Target; private gran!: WebGLTexture; private dye!: Target; private b0!: Target; private b1!: Target;
  private lampArr = new Float32Array(40);
  lost = false;
  onrestore: (() => void) | null = null;

  /** Shaders compile in the background; the page is already showing the flat drawing while this waits. */
  static async create(): Promise<Organism | null> {
    try { const o = new Organism(); await o.compiled(); return o; } catch (e) { if (import.meta.env.DEV || /debug/.test(location.search)) console.warn('Drawing without WebGL:', (e as Error).message); return null; }
  }

  private constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
    if (import.meta.env.DEV) { const d = gl.getExtension('WEBGL_debug_renderer_info'); console.info(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'webgl2'); }
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.progs = { field: this.prog(FIELD_VS, FIELD_FS), blur: this.prog(FULL_VS, BLUR_FS), craze: this.prog(FULL_VS, CRAZE_FS), agar: this.prog(FULL_VS, AGAR_FS), oat: this.prog(OAT_VS, OAT_FS), body: this.prog(FULL_VS, BODY_FS) };
    this.quadBuf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.quad = gl.createVertexArray()!; gl.bindVertexArray(this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.size(64, 64);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.field.fb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('half float target incomplete');
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
  }

  private par: { COMPLETION_STATUS_KHR: number } | null = null; private jobs: { p: WebGLProgram; s: WebGLShader[]; u: Prog['u'] }[] = [];
  private async compiled() {
    const gl = this.gl, wait = () => new Promise((r) => setTimeout(r, 12));
    if (this.par) for (const j of this.jobs) while (!gl.getProgramParameter(j.p, this.par.COMPLETION_STATUS_KHR)) await wait(); else await wait();
    for (const { p, s, u } of this.jobs) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + s.map((x) => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p));
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    }
    this.jobs = [];
  }

  private prog(vs: string, fs: string): Prog {
    const gl = this.gl, p = gl.createProgram()!, made: WebGLShader[] = [];
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s);
      gl.attachShader(p, s); made.push(s);
    }
    gl.linkProgram(p);
    const u: Prog['u'] = {}; this.jobs.push({ p, s: made, u });
    return { p, u };
  }

  private target(w: number, h: number, old?: Target): Target {
    const gl = this.gl;
    if (old) { gl.deleteFramebuffer(old.fb); gl.deleteTexture(old.tex); }
    const tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex };
  }

  private size(w: number, h: number) {
    if (w <= this.fw && h <= this.fh) return;
    this.fw = Math.max(this.fw, w); this.fh = Math.max(this.fh, h);
    const gl = this.gl;
    this.field = this.target(this.fw, this.fh, this.field);
    // A second attachment carries the grain of the streaming protoplasm.
    if (this.gran) gl.deleteTexture(this.gran);
    const g = this.target(this.fw, this.fh); gl.deleteFramebuffer(g.fb); this.gran = g.tex;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.field.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, g.tex, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    this.dye = this.target(this.fw, this.fh, this.dye);
    this.b0 = this.target(Math.ceil(this.fw / 4), Math.ceil(this.fh / 4), this.b0); this.b1 = this.target(Math.ceil(this.fw / 4), Math.ceil(this.fh / 4), this.b1);
  }

  veins(data: Float32Array, old?: Veins): Veins {
    const gl = this.gl;
    const v = old ?? { vao: gl.createVertexArray()!, buf: gl.createBuffer()!, count: 0 };
    gl.bindVertexArray(v.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, v.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    v.count = data.length / STRIDE;
    for (let i = 1; i <= 5; i++) { gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (i - 1) * 16); gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    return v;
  }
  /** x, y, radius, spare, rotation, seed, engulfed, hidden */
  oats(data: Float32Array, old?: Oats): Oats {
    const gl = this.gl, v = old ?? { vao: gl.createVertexArray()!, buf: gl.createBuffer()!, count: 0 };
    gl.bindVertexArray(v.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, v.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); v.count = data.length / 8;
    for (let i = 1; i <= 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null);
    return v;
  }
  free(v: Veins | Oats | undefined) { if (v) { this.gl.deleteVertexArray(v.vao); this.gl.deleteBuffer(v.buf); } }

  private fence: WebGLSync | null = null; private done = false;
  /** True once the GPU has worked through a frame. */
  finished() {
    const gl = this.gl; if (this.done) return true;
    if (!this.fence) { this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return false; }
    return (this.done = gl.getSyncParameter(this.fence, gl.SYNC_STATUS) === gl.SIGNALED);
  }

  private crazes = new Map<string, Target>();
  private craze(w: number, h: number): WebGLTexture {
    const gl = this.gl, key = `${Math.round(w)} ${Math.round(h)}`, had = this.crazes.get(key); if (had) return had.tex;
    if (this.crazes.size > 3) { const [k, t] = this.crazes.entries().next().value!; gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); this.crazes.delete(k); }
    const tw = Math.min(2400, Math.round(w * 1.4)), th = Math.min(2400, Math.round(h * 1.4)), t = this.target(tw, th), p = this.progs.craze;
    gl.useProgram(p.p); gl.viewport(0, 0, tw, th); gl.disable(gl.BLEND); gl.uniform2f(p.u.uWorld, w, h); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.crazes.set(key, t); return t.tex;
  }

  draw(parts: (Veins | undefined)[], oats: Oats | undefined, f: Frame) {
    const gl = this.gl, W = Math.round(f.cssW * f.dpr), H = Math.round(f.cssH * f.dpr);
    if (this.canvas.width < W) this.canvas.width = W;
    if (this.canvas.height < H) this.canvas.height = H;
    const fs = Math.min(f.dpr, 1.3), w = Math.round(f.cssW * fs), h = Math.round(f.cssH * fs);
    this.size(w, h);
    const n = Math.min(10, f.lamps.length);
    for (let i = 0; i < n; i++) { const l = f.lamps[i]; this.lampArr[i * 4] = l.x; this.lampArr[i * 4 + 1] = l.y; this.lampArr[i * 4 + 2] = l.r; this.lampArr[i * 4 + 3] = l.on; }

    gl.activeTexture(gl.TEXTURE0);
    const cracks = f.dry > 0 || f.dryBand[1] > f.dryBand[0] ? this.craze(f.worldW, f.worldH) : null;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, cracks); gl.activeTexture(gl.TEXTURE0);
    const F = this.progs.field;
    gl.useProgram(F.p); gl.viewport(0, 0, w, h);
    gl.uniform4f(F.u.uView, f.scale * fs, 0, 0, 0.62 / (f.scale * fs) * 1.449); gl.uniform2f(F.u.uRes, w, h);
    gl.uniform1f(F.u.uT, f.t); gl.uniform1f(F.u.uPulse, f.pulse); gl.uniform1f(F.u.uFan, f.fan); gl.uniform1f(F.u.uPub, f.pub); gl.uniform1f(F.u.uMapR, f.mapR);
    gl.uniform1f(F.u.uSwap, f.swap); gl.uniform1f(F.u.uDry, f.dry); gl.uniform1f(F.u.uFlow, f.flow); gl.uniform1f(F.u.uFlood, f.flood); gl.uniform1f(F.u.uDose, f.dose);
    gl.uniform1i(F.u.uLampN, n); gl.uniform1i(F.u.uTerrain, Math.min(n, f.fixed)); gl.uniform4fv(F.u.uLamps, this.lampArr); gl.uniform3fv(F.u.uLine, f.colors); gl.uniform3f(F.u.uRaw, 0.965, 0.773, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    for (const mode of f.pub > 0 ? [0, 1] : [0]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, mode ? this.dye.fb : this.field.fb); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(F.u.uMode, mode);
      for (const v of parts) if (v?.count) { gl.bindVertexArray(v.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.count); }
    }
    gl.disable(gl.BLEND);

    const B = this.progs.blur, bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), tw = Math.ceil(this.fw / 4), th = Math.ceil(this.fh / 4);
    gl.useProgram(B.p); gl.bindVertexArray(this.quad); gl.viewport(0, 0, bw, bh); gl.uniform1i(B.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    const k = Math.max(0.5, f.scale * fs * 0.85);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.b0.fb); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.field.tex); gl.uniform1i(B.u.uFirst, 1); gl.uniform2f(B.u.uClip, w / this.fw, h / this.fh); gl.uniform2f(B.u.uStep, (4 * k) / this.fw, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.b1.fb); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.b0.tex); gl.uniform1i(B.u.uFirst, 0); gl.uniform2f(B.u.uClip, bw / tw, bh / th); gl.uniform2f(B.u.uStep, 0, k / th); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, this.canvas.height - H, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.b1.tex); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.dye.tex); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.gran); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.field.tex);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const name of ['agar', 'oat', 'body'] as const) {
      const P = this.progs[name], u = P.u; gl.useProgram(P.p);
      if (name === 'oat') {
        if (!oats?.count || f.paper >= 1) continue;
        gl.uniform4f(u.uView, f.scale * f.dpr, 0, 0, 0); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDim, f.oatDim); gl.uniform1f(u.uFade, 1 - Math.min(1, f.paper * 1.6));
        gl.bindVertexArray(oats.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, oats.count); continue;
      }
      gl.bindVertexArray(this.quad);
      gl.uniform1i(u.uField, 0); gl.uniform1i(u.uBlur, 1); gl.uniform1i(u.uDye, 2); gl.uniform1i(u.uGran, 3); gl.uniform1i(u.uCraze, 4);
      gl.uniform2f(u.uClip, w / this.fw, h / this.fh); gl.uniform2f(u.uBlurClip, bw / tw, bh / th); gl.uniform2f(u.uWorld, f.worldW, f.worldH); gl.uniform2f(u.uTexel, 1 / w, 1 / h);
      gl.uniform1f(u.uPub, f.pub); gl.uniform1f(u.uPaper, f.paper); gl.uniform1f(u.uFlat, f.flat); gl.uniform1f(u.uRelief, f.relief); gl.uniform1f(u.uDry, f.dry); gl.uniform1f(u.uScale, f.scale * f.dpr); gl.uniform1f(u.uTime, f.t); gl.uniform1f(u.uSeed, f.seed);
      gl.uniform3fv(u.uWet, f.wet); gl.uniform2fv(u.uDryBand, f.dryBand); gl.uniform1i(u.uLampN, n); gl.uniform1i(u.uTerrain, Math.min(n, f.terrain)); gl.uniform4fv(u.uLamps, this.lampArr); gl.uniform1f(u.uDark, f.dark);
      const s = f.sign, d = f.dish;
      if (s) gl.uniform4f(u.uSign, s[0], s[1], s[2], s[3]); else gl.uniform4f(u.uSign, 0, 0, -1, 0);
      if (d) gl.uniform4f(u.uDish, d[0], d[1], d[2], 0); else gl.uniform4f(u.uDish, 0, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
}
