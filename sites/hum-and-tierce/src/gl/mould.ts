// Core, cope, strickle boards and the stream of metal, all cut from the visitor's outline.
import * as THREE from 'three';
import type { Profile } from '../profile.ts';
import { rng } from '../bell-dsp.ts';
import { NOISE, uNoise } from './noise.ts';
import { TILE, bakeSurface, type Surface } from './bake.ts';

const TAU = Math.PI * 2;
/** The cope is left open at the front by this half angle, so you can see in. */
export const WINDOW = 1.02;
export const COPE = { r: 1.36, top: 1.13 };

const loamUniforms = () => ({ uSweep: { value: 0 }, uFrom: { value: 0 }, uWet: { value: 1 }, uCrack: { value: 0 }, uR: { value: 0.5 }, uFire: { value: 0 }, uFireY: { value: 0 }, uFloor: { value: 0 } });
type LoamU = ReturnType<typeof loamUniforms>;

/** Where a point of the painted square lands, and which way the square lies there, worked out with the shape:
 *  round the bell on curved faces, straight across on cut ones, so the mud is never stretched. */
const MAP = /* glsl */ `attribute vec2 aMap; attribute vec3 aTu, aTv; varying vec2 vMap; varying vec3 vTu, vTv, vP; varying float vRise;`;

function loamMaterial(u: LoamU, pieces: boolean, surf: Surface) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0, side: pieces ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: 0.4 });
  const maps = { uRelief: { value: surf.relief }, uTint: { value: surf.tint } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, maps);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform float uCrack, uR, uSweep, uFrom; ${MAP}
${pieces ? 'attribute vec3 aMid, aIn; attribute vec4 aSeed; attribute vec2 aMapIn;' : ''}
mat3 rot(vec3 a, float t){ float c=cos(t), s=sin(t), k=1.-c; return mat3(a.x*a.x*k+c,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s,a.y*a.y*k+c,a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,a.z*a.z*k+c); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vP = position; vMap = aMap; vec3 tu = aTu, tv = aTv; vRise = 1.;
${pieces ? 'float ct = max(0., uCrack * 1.75 - aSeed.x * .6); mat3 spin = rot(normalize(aSeed.yzw - .5), ct * ct * (2. + 5. * aSeed.y)); objectNormal = spin * objectNormal; tu = spin * tu; tv = spin * tv;' : ''}
vTu = normalize(normalMatrix * tu); vTv = normalize(normalMatrix * tv);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
${pieces ? `// Loam is thrown on behind the board and builds up from the shape outwards: nothing at the board, full depth a third of a turn back.
float back = uSweep - mod(atan(position.x, position.z) - uFrom + 12.5663706, 6.2831853); vRise = smoothstep(0., 1.15, back); transformed = mix(aIn, position, vRise); vP = transformed; vMap = mix(aMapIn, aMap, vRise);
if (ct > 0.) { vec3 out2 = normalize(vec3(aMid.x, 0., aMid.z));
  float open = min(ct * 6., 1.);
  transformed = aMid + spin * (position - aMid) * (1. - .10 * open) + out2 * uR * (open * .04 + ct * (.16 + .42 * aSeed.z)) * vec3(out2.x > 0. ? .35 : 1.4, 1., 1.) - vec3(0., uR * 4.6 * ct * ct, 0.); }` : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uSweep, uFrom, uWet, uR, uFire, uFireY; uniform sampler2D uRelief, uTint; varying vec2 vMap; varying vec3 vTu, vTv, vP; varying float vRise;
float gWet; vec4 gRel, gTin;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float a = mod(atan(vP.x, vP.z) - uFrom + 12.5663706, 6.2831853);
  if (a > uSweep) discard;
  gRel = texture2D(uRelief, vMap); gTin = texture2D(uTint, vMap); float broad = texture2D(uTint, vMap * .31 + .37).r, patchy = texture2D(uTint, vMap * .17 + .11).r;
  float behind = uSweep - a; // it dries from the high places first, and unevenly
  gWet = uWet * (1. - smoothstep(.25, 3.0, behind + (gRel.b - .5) * 1.6 + (broad - .5) * 1.4)); gWet = max(gWet, .22 * uWet * smoothstep(.55, .25, gRel.b));
  float deep = smoothstep(.18, .62, gRel.b), tone = gTin.r * .5 + broad * .5;
  vec3 dry = mix(vec3(.060,.068,.045), vec3(.190,.204,.142), smoothstep(.25,.72,tone)); dry = mix(dry, vec3(.140,.172,.130), smoothstep(.40,.72,patchy) * .6);
  vec3 c = dry * mix(.34, 1.10, deep) * (.90 + .20 * gTin.a);
  c = mix(c, vec3(.235,.250,.215) * (.7 + .6 * gTin.a), gTin.g * .75);          // stones
  c = mix(c, mix(vec3(.30,.27,.13), vec3(.46,.42,.23), gTin.a * .4 + tone * .6), smoothstep(.10,.55,gRel.a) * .9);  // straw
  diffuseColor.rgb = mix(c, c * vec3(.30,.31,.29), gWet); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.97 - .12 * smoothstep(.1,.5,gRel.a), .40 + .26 * smoothstep(.35,.75,gRel.b), smoothstep(.15,.85,gWet));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 g = gRel.xy * 2. - 1.; g *= mix(1.75, .62, gWet); normal = normalize(normal - (normalize(vTu) * g.x + normalize(vTv) * g.y)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float lvl = smoothstep(uFireY + .10 * uR, uFireY - .45 * uR, vP.y); float d = length(vP.xz) / uR;
  totalEmissiveRadiance += vec3(.62,.12,.014) * uFire * lvl * pow(smoothstep(1.30, .60, d), 1.6) * (.35 + .9 * gRel.b); }`);
  };
  m.customProgramCacheKey = () => `loam ${pieces}`;
  return m;
}

/** Shell between the bell's outside and the flask, cut into chunks that fit together until they do not. */
function copeGeometry(p: Profile) {
  const r = rng(21), A = 11, ROWS = [0, 0.18, 0.38, 0.57, 0.7576, 1], B = 5, R = p.radius, top = p.height * COPE.top, S = 7;
  const span = TAU - 2 * WINDOW, node: { a: number; v: number }[][] = [];
  for (let i = 0; i <= A; i++) { node.push([]); for (let j = 0; j <= B; j++) node[i].push({ a: WINDOW + (span * (i + (i && i < A ? (r() - 0.5) * 0.55 : 0))) / A, v: ROWS[j] + (j && j < 4 ? (r() - 0.5) * 0.1 : 0) }); }
  // Inner surface follows the outline up the side, over the crown and in to the sprue.
  const line = p.outer, sprue = R * 0.13;
  const innerAt = (v: number): [number, number] => {
    const f = v * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)), t = f - i;
    return [Math.max(sprue, line[i][0] + (line[i + 1][0] - line[i][0]) * t), line[i][1] + (line[i + 1][1] - line[i][1]) * t];
  };
  const outerAt = (v: number): [number, number] => {
    const u = v * 1.32; const w = R * COPE.r;
    if (u < 1) return [w * (1 - 0.10 * u), -R * 0.03 + (top + R * 0.03) * u];
    return [w * 0.9 + (sprue - w * 0.9) * ((u - 1) / 0.32), top];
  };
  const pos: number[] = [], mid: number[] = [], seed: number[] = [], idx: number[] = [], map: number[] = [], tu: number[] = [], tv: number[] = [], inn: number[] = [], mapIn: number[] = [];
  const bil = (i: number, j: number, s: number, t: number, k: 'a' | 'v') => (node[i][j][k] * (1 - s) + node[i + 1][j][k] * s) * (1 - t) + (node[i][j + 1][k] * (1 - s) + node[i + 1][j + 1][k] * s) * t;
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const at = (s: number, t: number, d: number): [number, number, number] => {
      const a = bil(i, j, s, t, 'a'), v = bil(i, j, s, t, 'v'), q = innerAt(v), o = outerAt(v), x = q[0] + (o[0] - q[0]) * d, y = q[1] + (o[1] - q[1]) * d;
      return [Math.sin(a) * x, y, Math.cos(a) * x];
    };
    const c = at(0.5, 0.5, 0.5), sd = [r() * 0.5 + (1 - j / B) * 0.5, r(), r(), r()];
    // `kind`: 0 curved (map round the bell), 1 cut (map from the axis out), 2 level.
    const face = (kind: number, f: (u: number, w: number) => [s: number, t: number, d: number]) => {
      const o = pos.length / 3;
      for (let y = 0; y <= S; y++) for (let x = 0; x <= S; x++) {
        const [s, t, d] = f(x / S, y / S), q = at(s, t, d), a = bil(i, j, s, t, 'a'), rr = Math.hypot(q[0], q[2]); pos.push(...q); mid.push(...c); seed.push(...sd); inn.push(...at(s, t, 0));
        const q0 = at(s, t, 0), r0 = Math.hypot(q0[0], q0[2]);
        if (kind === 0) mapIn.push((a * 1.05) / TILE, q0[1] / (R * TILE)); else if (kind === 1) mapIn.push(r0 / (R * TILE) + 0.21 * i, q0[1] / (R * TILE) + 0.13 * i); else mapIn.push(q0[0] / (R * TILE), q0[2] / (R * TILE));
        const around = [Math.cos(a), 0, -Math.sin(a)], away = [Math.sin(a), 0, Math.cos(a)];
        if (kind === 0) { map.push((a * R * 1.05) / (R * TILE), q[1] / (R * TILE)); tu.push(...around); tv.push(0, 1, 0); }
        else if (kind === 1) { map.push(rr / (R * TILE) + 0.21 * i, q[1] / (R * TILE) + 0.13 * i); tu.push(...away); tv.push(0, 1, 0); }
        else { map.push(q[0] / (R * TILE), q[2] / (R * TILE)); tu.push(1, 0, 0); tv.push(0, 0, 1); }
      }
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = o + y * (S + 1) + x; idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); }
    };
    face(j === B - 1 ? 2 : 0, (u, w) => [u, w, 1]); face(0, (u, w) => [1 - u, w, 0]);
    face(1, (u, w) => [0, w, u]); face(1, (u, w) => [1, w, 1 - u]);
    face(2, (u, w) => [u, 1, 1 - w]); face(2, (u, w) => [u, 0, w]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aMid', new THREE.Float32BufferAttribute(mid, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  g.setAttribute('aMap', new THREE.Float32BufferAttribute(map, 2)); g.setAttribute('aTu', new THREE.Float32BufferAttribute(tu, 3)); g.setAttribute('aTv', new THREE.Float32BufferAttribute(tv, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(inn, 3));
  g.setAttribute('aMapIn', new THREE.Float32BufferAttribute(mapIn, 2)); g.setIndex(idx); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
  return g;
}
export function coreLine(p: Profile): [number, number][] {
  const f = p.innerAt(0) + p.radius * 0.02;
  return [[0, -p.radius * 0.16], [p.radius * 1.2, -p.radius * 0.16], [p.radius * 1.18, -p.radius * 0.02], [f, -0.0005], ...p.inner.map((q) => [q[0], q[1]] as [number, number])];
}
const lathe = (pts: [number, number][], seg = 96, from = 0) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg, from);
/** The core, with the painted square wrapped round it and measured along its profile. */
function coreGeometry(p: Profile) {
  const line = coreLine(p), g = lathe(line, 128, Math.PI), n = line.length, pos = g.attributes.position, R = p.radius, map: number[] = [], tu: number[] = [], tv: number[] = [], run = [0];
  for (let j = 1; j < n; j++) run.push(run[j - 1] + Math.hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]));
  for (let k = 0; k < pos.count; k++) {
    const j = k % n, i = Math.floor(k / n), a = Math.PI + (i / 128) * TAU, b = line[Math.min(n - 1, j + 1)], c = line[Math.max(0, j - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, dr = (b[0] - c[0]) / l, dy = (b[1] - c[1]) / l;
    map.push((i / 128) * 4 + 0.3, run[j] / (R * TILE)); tu.push(Math.cos(a), 0, -Math.sin(a)); tv.push(dr * Math.sin(a), dy, dr * Math.cos(a));
  }
  g.setAttribute('aMap', new THREE.Float32BufferAttribute(map, 2)); g.setAttribute('aTu', new THREE.Float32BufferAttribute(tu, 3)); g.setAttribute('aTv', new THREE.Float32BufferAttribute(tv, 3)); return g;
}
/** Planed oak for the strickle boards, muddy along the edge that does the work. */
function boardMaterial(surf: Surface, u: { uEdge: THREE.IUniform; uInside: THREE.IUniform<number>; uR: THREE.IUniform<number>; uH: THREE.IUniform<number> }, mud: Surface) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, envMapIntensity: 0.7 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uRelief: { value: surf.relief }, uTint: { value: surf.tint }, uMud: { value: mud.relief } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNo = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNo; uniform sampler2D uRelief, uTint, uMud, uEdge; uniform float uInside, uR, uH; uniform mat3 normalMatrix; vec4 gB; float gMud;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vW.xy / uR; gB = texture2D(uRelief, q / ${TILE.toFixed(3)}); vec4 t = texture2D(uTint, q / ${TILE.toFixed(3)}); vec4 m = texture2D(uMud, q * 1.3 / ${TILE.toFixed(3)});
  vec3 c = mix(vec3(.27,.285,.225), vec3(.42,.435,.355), t.r); c = mix(c, c * vec3(.50,.47,.38), t.g * .9); c *= 1. - .55 * gB.a; c *= 1. - .8 * t.b; c *= .92 + .14 * t.a;
  float edge = texture2D(uEdge, vec2(vW.y / uH, .5)).r, far = (uInside > .5 ? edge - vW.x : vW.x - edge) / uR; gMud = (1. - smoothstep(.015, .10 + .16 * (m.b - .3), far)) * step(abs(vNo.z), 2.); gMud = max(gMud, smoothstep(.80,.93, texture2D(uMud, q * .9 + .3).b) * .8 * (1. - smoothstep(.1,.5,far)));
  diffuseColor.rgb = mix(c, vec3(.050,.050,.036) * (.6 + m.b), gMud); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.70 + .2 * gB.a, .34, gMud);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (abs(vNo.z) > .5) { vec2 g = (gB.xy * 2. - 1.) * (1. - gMud); normal = normalize(normal - normalize(normalMatrix * vec3(1.,0.,0.)) * g.x - normalize(normalMatrix * vec3(0.,1.,0.)) * g.y); }`);
  };
  m.customProgramCacheKey = () => 'strickle';
  return m;
}

/** A board whose working edge is the outline: outside the core, or inside the cope. */
function boardGeometry(p: Profile, inside: boolean) {
  const s = new THREE.Shape(), R = p.radius;
  if (!inside) {
    const l = p.inner.filter((_, i) => i % 2 === 0); s.moveTo(l[0][0], l[0][1]);
    for (const [x, y] of l) s.lineTo(x, y);
    s.lineTo(0, p.height + R * 0.12); s.lineTo(R * 0.6, p.height + R * 0.12); s.quadraticCurveTo(R * 1.24, p.height * 0.92, R * 1.24, p.height * 0.5); s.lineTo(R * 1.24, 0);
  } else {
    const l = p.outer.filter((_, i) => i % 2 === 0); s.moveTo(R * 0.07, 0); s.lineTo(l[0][0], l[0][1]);
    for (const [x, y] of l) s.lineTo(Math.max(R * 0.07, x), y);
    s.lineTo(R * 0.07, p.height);
  }
  s.closePath();
  if (!inside) { const h = new THREE.Path(); h.absellipse(R * 0.98, p.height * 0.74, R * 0.12, R * 0.055, 0, TAU, true, -0.5); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: R * 0.045, bevelEnabled: true, bevelSize: R * 0.006, bevelThickness: R * 0.006, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -R * 0.0225); return g;
}
/** Silver oak: grain drawn in the shader along `axis`. */
export const oakMaterial = (axis: 'x' | 'y' = 'y', color = '#8b978d', k = 1) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, envMapIntensity: 0.8 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = uNoise;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 w = vW${axis === 'x' ? '.yxz' : ''} * ${k.toFixed(3)}; float g = fbm(vec3(w.x * 88. + 2.4 * vnoise(w * 5.), w.y * 2.6, w.z * 70.)), fine = vnoise(vec3(w.x * 260., w.y * 9., w.z * 200.)), c = vnoise(vec3(w.x * 120. + 1.5 * vnoise(w * 3.), w.y * 1.3, w.z * 100.)); diffuseColor.rgb *= mix(vec3(.60,.64,.60), vec3(1.06), smoothstep(.25,.70,g)) * (.90 + .16 * fine) * (1. - .55 * smoothstep(.84,.93,c)); }`);
  };
  m.customProgramCacheKey = () => `oak ${axis} ${k}`;
  return m;
};

export class Mould {
  readonly root = new THREE.Group();
  private core = new THREE.Group(); private copeG = new THREE.Group();
  private uCore = loamUniforms(); private uCope = loamUniforms();
  private coreMesh: THREE.Mesh; private brick: THREE.Mesh; private copeMesh: THREE.Mesh; private board1: THREE.Mesh; private board2: THREE.Mesh; private post: THREE.Mesh; private plate: THREE.Mesh;
  private stream: THREE.Mesh; /** Added to the scene itself and never hidden: a light that comes and goes recompiles every material. */
  readonly fire = new THREE.PointLight('#ff8a3a', 0, 0, 1.6);
  private streamU = { uTime: { value: 0 }, uOn: { value: 0 } };
  private dirty = true;
  private edges = [0, 1].map(() => { const t = new THREE.DataTexture(new Float32Array(64), 64, 1, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; return t; });
  private uBoard = this.edges.map((t, i) => ({ uEdge: { value: t }, uInside: { value: i }, uR: { value: 0.5 }, uH: { value: 1 } }));
  constructor(iron: THREE.Material, renderer: THREE.WebGLRenderer) {
    const e = new THREE.BufferGeometry(), mud = bakeSurface(renderer, 'loam'), oak = bakeSurface(renderer, 'oak');
    const brickMat = new THREE.MeshStandardMaterial({ color: '#4d5c53', roughness: 0.95 });
    brickMat.onBeforeCompile = (sh) => {
      sh.uniforms.uNoise = uNoise;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
{ float rows = vW.y / .062, r = floor(rows), a = atan(vW.x, vW.z) * 3.1830989 + r * .5; vec2 f = vec2(fract(a), fract(rows)); vec2 w = vec2(fwidth(a), fwidth(rows));
  float j = max(1. - smoothstep(.02, .05 + w.x, min(f.x, 1. - f.x)), 1. - smoothstep(.05, .11 + w.y, min(f.y, 1. - f.y)));
  diffuseColor.rgb *= mix(.62 + .55 * h31(vec3(floor(a), r, 1.)), 1.35, j * .6) * (.8 + .4 * fbm(vW * 22.)); }`);
    };
    brickMat.customProgramCacheKey = () => 'brick';
    this.coreMesh = new THREE.Mesh(e, loamMaterial(this.uCore, false, mud)); this.brick = new THREE.Mesh(e, brickMat); this.board1 = new THREE.Mesh(e, boardMaterial(oak, this.uBoard[0], mud)); this.board2 = new THREE.Mesh(e, boardMaterial(oak, this.uBoard[1], mud));
    this.copeMesh = new THREE.Mesh(e, loamMaterial(this.uCope, true, mud)); this.post = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), iron);
    this.plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, 1, 96), iron);
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 40, true), new THREE.ShaderMaterial({
      uniforms: this.streamU, transparent: true,
      vertexShader: `uniform float uTime; varying vec2 vU; varying float vF; void main(){ vU = uv; vec3 p = position; float n = sin(uv.y*21. + uTime*17.)*.10 + sin(uv.y*9.+uTime*11.+uv.x*6.28)*.12; p.xz *= (.62 + .38*uv.y) * (1. + n); vec4 mv = modelViewMatrix*vec4(p,1.); vec3 nn = normalize(normalMatrix*vec3(normal.x,0.,normal.z)); vF = nn.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime, uOn; varying vec2 vU; varying float vF; void main(){ if (1. - vU.y > uOn) discard; float s = sin(vU.x*37. + uTime*3.)*.5+.5; vec3 c = mix(vec3(1.,.47,.10), vec3(1.,.93,.70), smoothstep(.15,.9,vF)); c = mix(c, vec3(1.,.985,.90), s*.35*vF); gl_FragColor = vec4(c,1.); }`,
    }));
    this.core.add(this.coreMesh, this.brick, this.board1, this.plate); this.copeG.add(this.copeMesh, this.board2);
    this.root.add(this.core, this.copeG, this.post, this.stream);
  }
  invalidate() { this.dirty = true; }
  /** Cut the boards and the flask now, so the chapter does not hitch when it arrives. */
  prebuild(p: Profile) { if (this.dirty) this.build(p); }
  private build(p: Profile) {
    const swap = (m: THREE.Mesh, g: THREE.BufferGeometry) => { m.geometry.dispose(); m.geometry = g; };
    const R = p.radius;
    swap(this.coreMesh, coreGeometry(p));
    swap(this.brick, lathe([[R * 1.1, -R * 0.16], [R * 1.1, -R * 0.05], ...p.inner.map(([x, y]) => [Math.max(0, x - R * 0.045), Math.max(0, y - R * 0.035)] as [number, number])]));
    swap(this.board1, boardGeometry(p, false)); swap(this.board2, boardGeometry(p, true)); swap(this.copeMesh, copeGeometry(p));
    this.uCore.uR.value = this.uCope.uR.value = R; this.dirty = false;
    this.edges.forEach((t, i) => { const d = t.image.data as Float32Array, line = i ? p.outer : p.inner; for (let k = 0; k < 64; k++) { const y = ((k + 0.5) / 64) * p.height; let j = 1; while (j < line.length - 1 && line[j][1] < y) j++; const [r0, y0] = line[j - 1], [r1, y1] = line[j]; d[k] = r0 + (r1 - r0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1))); } t.needsUpdate = true; this.uBoard[i].uR.value = R; this.uBoard[i].uH.value = p.height; });
  }
  /** `core`, `cope`: sweeps 0..1. `down`: how far the core has been lowered out of the way. `up`: the whole mould rising into view. */
  update(p: Profile, s: { core: number; cope: number; board: number; down: number; up: number; crack: number; flow: number; fill: number; heat: number; time: number; still: boolean }) {
    this.root.visible = s.up > 0.001 && s.crack < 0.995;
    if (!this.root.visible) { this.fire.intensity = 0; return; }
    if (this.dirty) this.build(p);
    const R = p.radius, H = p.height, u1 = this.uCore, u2 = this.uCope;
    this.root.position.y = -(1 - s.up) * H * 2.4;
    this.core.position.y = -s.down * H * 2.1 - s.crack * s.crack * H * 5;
    // The board spends most of the scroll on the side you can see.
    const go = (f: number, from: number, all: number) => { const seen = (Math.PI - from) / all; return f < 0.72 ? (f / 0.72) * seen : seen + ((f - 0.72) / 0.28) * (1 - seen); };
    const a1 = go(s.core, 0.35, TAU) * TAU;
    // The board starts at the front, so the visitor meets the working edge first.
    u1.uFrom.value = 0.35; u1.uSweep.value = s.core >= 1 ? 9 : a1; u1.uWet.value = 1 - Math.min(1, s.cope * 1.5);
    this.board1.visible = s.core < 1; this.board1.rotation.y = 0.35 + a1 - Math.PI / 2;
    // The second board comes down the post as the core sinks away below it.
    this.copeG.visible = s.board > 0.001; this.copeMesh.visible = s.cope > 0.002; this.board2.position.y = (1 - s.board) * H * 1.7;
    const span = TAU - 2 * WINDOW, a2 = go(s.cope, WINDOW, span) * span;
    u2.uFrom.value = WINDOW - 0.02; u2.uSweep.value = s.cope >= 1 ? 9 : a2 + 0.02 + 1.2 * s.cope * s.cope; u2.uWet.value = s.cope < 1 ? 1 : s.down; u2.uCrack.value = s.crack;
    this.board2.visible = s.cope < 1; this.board2.rotation.y = WINDOW + a2 - Math.PI / 2;
    this.post.visible = s.cope < 1 || s.down > 0.05; this.post.position.x = 0; this.post.scale.set(R * 0.035, H * 3.2, R * 0.035); this.post.position.y = H * 0.9;
    this.plate.scale.set(R * 1.46, R * 0.07, R * 1.46); this.plate.position.y = -R * 0.195;
    const lit = s.heat * Math.min(1, s.fill * 3) * (s.fill > 0.01 ? 1 : 0);
    for (const u of [u1, u2]) { u.uFire.value = lit * (1 - s.crack); u.uFireY.value = Math.min(1, s.fill) * H; }
    this.fire.intensity = lit * R * R * 3.2 * (1 - s.crack * 0.6); this.fire.position.set(0, H * Math.min(0.9, s.fill * 0.6 + 0.05), R * 1.9);
    const top = H * 4, foot = H * (0.98);
    this.stream.visible = s.flow > 0.001; this.stream.scale.set(R * 0.062, top - foot, R * 0.062); this.stream.position.y = (top + foot) / 2;
    this.streamU.uOn.value = s.flow; if (!s.still) this.streamU.uTime.value = s.time;
  }
}
