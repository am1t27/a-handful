// Bell metal. One physical material patched with what the page needs from it: turning marks,
// casting pits, ringing, heat, the pour level, four centuries of weather, and a raised inscription.
import * as THREE from 'three';
import { GAIN, M, NODE } from '../ring.ts';
import { NOISE, uNoise } from './noise.ts';

export interface BronzeUniforms {
  [key: string]: THREE.IUniform;
  uRing: THREE.IUniform<Float32Array>; uRadius: THREE.IUniform<number>; uHeight: THREE.IUniform<number>;
  uAge: THREE.IUniform<number>; uHeat: THREE.IUniform<number>; uFill: THREE.IUniform<number>;
  uNodes: THREE.IUniform<number>; uSolo: THREE.IUniform<number>; uTurned: THREE.IUniform<number>;
  uText: THREE.IUniform<THREE.Texture | null>; uTextOn: THREE.IUniform<number>; uBand: THREE.IUniform<THREE.Vector2>; uTextSpan: THREE.IUniform<number>; uTextFit: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
}
export const bronzeUniforms = (): BronzeUniforms => ({
  uRing: { value: new Float32Array(5) }, uRadius: { value: 0.5 }, uHeight: { value: 1 },
  uAge: { value: 0 }, uHeat: { value: 0 }, uFill: { value: 2 }, uNodes: { value: 0 }, uSolo: { value: -1 }, uTurned: { value: 0 },
  uText: { value: null }, uTextOn: { value: 0 }, uBand: { value: new THREE.Vector2(0.7, 0.8) }, uTextSpan: { value: 0.5 }, uTextFit: { value: 1 }, uTime: { value: 0 },
});

const modes = M.map((m, k) => `  { float s = shapeAt(${NODE[k].toFixed(2)}, v), a = uRing[${k}] * s; d += a * cos(${m}. * th); dt -= a * ${m}. * sin(${m}. * th); dv += uRing[${k}] * (shapeAt(${NODE[k].toFixed(2)}, v + .02) - s) * cos(${m}. * th) / .02; }`).join('\n');

/** `far` leaves out surface relief nobody can see on a bell a hundred pixels wide. */
export function makeBronze(u: BronzeUniforms, far = false) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#776145', metalness: 1, roughness: 0.3, anisotropy: 0.4, anisotropyRotation: Math.PI / 2, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uNoise });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 aBell; uniform float uRing[5]; uniform float uRadius, uHeight;
varying vec3 vP; varying vec2 vB; varying float vDisp;
float shapeAt(float n, float v){ float b = clamp(1.-v,0.,1.); return n > .01 ? b * (1. - v/n) / (1. + .9*v/n) : pow(b,1.35); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vP = position; vB = aBell;
float v = aBell.x, th = atan(position.x, position.z + 1e-6) - 1.5707963, d = 0., dt = 0., dv = 0.;
${modes}
float g = ${GAIN.toFixed(4)} * uRadius, rr = max(length(position.xz), 1e-3);
vec2 rad = position.xz / rr; vec3 tang = vec3(rad.y, 0., -rad.x);
vDisp = d;
objectNormal = normalize(objectNormal - tang * (g * dt / rr) * length(objectNormal.xz) - vec3(0.,1.,0.) * (g * dv / uHeight) * length(objectNormal.xz));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed.xz += rad * d * g * smoothstep(0., .06 * uRadius, rr);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uAge, uHeat, uFill, uRadius, uHeight, uNodes, uSolo, uTurned, uTextOn, uTextSpan, uTextFit, uTime; uniform vec2 uBand; uniform sampler2D uText;
varying vec3 vP; varying vec2 vB; varying float vDisp;
${NOISE}
vec3 bumpBy(vec3 pos, vec3 n, float h, float face){
  vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * face;
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }
float band(float x, float w){ return 1. - smoothstep(w * .5, w, abs(x)); }
vec3 hot(float t){ // t: 0 cold, 1 pouring
  vec3 c = mix(vec3(.0), vec3(.34,.030,.006), smoothstep(.27,.47,t));
  c = mix(c, vec3(.92,.115,.012), smoothstep(.42,.66,t)); c = mix(c, vec3(2.2,.72,.09), smoothstep(.66,.90,t)); return mix(c, vec3(4.0,2.55,.92), smoothstep(.88,1.,t)); }
float gPat, gText, gIn, gGround; uniform mat3 normalMatrix;
vec2 textAt(vec3 p){ return vec2(atan(p.x, p.z) / 6.2831853 / uTextSpan + .5, ((vB.x - uBand.x) / (uBand.y - uBand.x) - .5) / uTextFit + .5); }
float shapeAt(float n, float v){ float b = clamp(1.-v,0.,1.); return n > .01 ? b * (1. - v/n) / (1. + .9*v/n) : pow(b,1.35); }
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  if (vB.x > uFill) discard;
  float unit = 1. / uRadius; vec3 q = vP * unit; float th = atan(vP.x, vP.z);
  gIn = vB.y;
  float tone = fbm(q * vec3(2.2, 3.4, 2.2) + 3.), fine = vnoise(q * 46.);
  // Fresh bronze is not one colour: a little redder in the hollows, paler where the tool rubbed.
  diffuseColor.rgb *= mix(vec3(.40,.36,.25), vec3(1.05,1.02,.96), smoothstep(.24,.78,tone));
  // Weather. Sulphides first (dull, then brown), then green salts from the shoulder down in runs.
  gPat = 0.;
  if (uAge > .001) {
  float a = uAge, brown = smoothstep(.12,.42,a);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.098,.058,.034) * (.4 + 1.2 * tone), brown * .96);
  float runs = fbm(vec3(th * 9., q.y * .75, 2.)) * .62 + fbm(vec3(th * 34., q.y * 1.6, 9.)) * .38;
  float reach = smoothstep(.34, .98, a) * 1.75;
  float depth = 1. - vB.x;                                  // 0 at the crown, 1 at the lip
  gPat = smoothstep(-.09, .13, reach - depth * .95 - runs * .62 + .02 * fine) * smoothstep(.3,.44,a);
  gPat = max(gPat, smoothstep(.94, 1., a)); gPat *= 1. - gIn * .55;
  vec3 green = mix(vec3(.205,.40,.315), vec3(.50,.70,.59), smoothstep(.28,.78, tone * .55 + runs * .5 + fine * .08));
  diffuseColor.rgb = mix(diffuseColor.rgb, green, gPat); }
  diffuseColor.rgb *= 1. - .82 * smoothstep(.03,.35,uHeat);
  gText = 0.; gGround = 0.;
  if (uTextOn > .001 && gIn < .5) {
    vec2 t = textAt(vP), k = vec2(0.);
    if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) k = texture2D(uText, t).rg * uTextOn;
    gText = k.r;
    // The ground of the band stays as it left the sand, dark and matt; only the letters are rubbed bright.
    gGround = uTextOn * smoothstep(-.05, .06, (t.y - .5) * uTextFit + .5) * smoothstep(1.05, .94, (t.y - .5) * uTextFit + .5);
    diffuseColor.rgb *= mix(1., .50 - .30 * k.g, gGround * (1. - gText)); diffuseColor.rgb *= 1. + .5 * gText;
  }
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  vec3 q = vP / uRadius; float yy = q.y;
  float w1 = fwidth(yy * 130.), w2 = fwidth(yy * 420.);
  float marks = vnoise(vec3(yy * 130., 1., 1.)) * (1. - smoothstep(.4, 1.4, w1)) + .6 * vnoise(vec3(yy * 420., 5., 1.)) * (1. - smoothstep(.4, 1.4, w2));
  float smear = fbm(q * 5. + 11.);
  roughnessFactor = mix(roughnessFactor, .19 + .09 * marks + .20 * smear, .85);
  roughnessFactor += .34 * smoothstep(0., .3, uAge);
  roughnessFactor = mix(roughnessFactor, .95, gPat);
  roughnessFactor = mix(roughnessFactor, .56, gGround * (1. - gText));
  roughnessFactor = mix(roughnessFactor, .24, gText * (1. - smoothstep(0.,.3,uAge)));
}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor *= 1. - .22 * smoothstep(.15,.45,uAge); metalnessFactor = mix(metalnessFactor, 0., gPat); metalnessFactor *= 1. - smoothstep(.1,.4,uHeat) * .85;`)
      .replace(far ? '#none' : '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 q = vP / uRadius; float yy = q.y, w1 = fwidth(yy * 130.), w3 = fwidth(yy * 60.);
  float pit = vnoise(q * 92.), pits = smoothstep(.86,.97,pit) * smoothstep(.45,.7,vnoise(q * 9.)) * (1. - smoothstep(.3,1.1,fwidth(q.y * 92.) + fwidth(q.x * 92.)));
  float h = vnoise(vec3(yy * 130., 1., 1.)) * .0006 * (1. - smoothstep(.35, 1.1, w1));
  h += (fbm(q * 7.) - .5) * .011 + (vnoise(q * 30.) - .5) * .0010 - pits * .0009;
  h += gIn * uTurned * (.5 + .5 * sin(yy * 251.)) * .0040 * (1. - smoothstep(.16,.52,w3));
  if (gPat > .001) h += gPat * (vnoise(q * 90.) * .004 + .010);
  h += gGround * (1. - gText) * (vnoise(q * 74.) - .5) * .0030;
  float graze = smoothstep(.06, .42, abs(dot(normal, normalize(vViewPosition))));
  normal = bumpBy(-vViewPosition, normal, h * uRadius * graze, faceDirection);
  if (gGround > .01) { // letters: slope taken from the height map itself, so the edges stay smooth
    vec2 t = textAt(vP); if (t.x > .002 && t.x < .998 && t.y > .01 && t.y < .99) {
      float px = 6.2831853 * uTextSpan * length(vP.xz), py = (uBand.y - uBand.x) * uHeight * uTextFit; vec2 e = vec2(.012 * py / px, .012);
      float dx = texture2D(uText, t + vec2(e.x, 0.)).r - texture2D(uText, t - vec2(e.x, 0.)).r, dy = texture2D(uText, t + vec2(0., e.y)).r - texture2D(uText, t - vec2(0., e.y)).r;
      vec3 rx = normalize(vec3(vP.z, 0., -vP.x));
      normal = normalize(normal - uTextOn * 1.15 * (normalize(normalMatrix * rx) * dx + normalize(normalMatrix * vec3(0.,1.,0.)) * dy)); } }
}`)
      .replace('#include <lights_physical_fragment>', `
{ // Where the normal turns within a pixel the highlight has to widen, or it breaks into steps at the edge.
  vec3 turnN = fwidth(normal); roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + min(.35 * dot(turnN, turnN), .30))); }
#include <lights_physical_fragment>
{ vec3 turnG = fwidth(normalize(vNormal)); material.clearcoatRoughness = min(1., material.clearcoatRoughness + 1.6 * length(turnG)); }
material.clearcoat *= (1. - smoothstep(.0,.16,uAge)) * (1. - smoothstep(.0,.12,uHeat)) * (1. - gIn) * (1. - .8 * gGround * (1. - gText)) * (.62 + .38 * smoothstep(.3,.6,fbm(vP / uRadius * 3.1 + 5.)));`)
      // The polish shows the room, not the lamps: a point of light would read as plastic.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nclearcoatSpecularDirect = vec3(0.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (uHeat > .001) {
  vec3 q = vP / uRadius;
  float skin = fbm(q * 4. + vec3(0., -uTime * .06, 0.));
  float face = abs(dot(normalize(normal), normalize(vViewPosition)));
  // Thin edges cool first; oxide drifts over the surface in dull rafts; the fresh top of the metal is brightest.
  float raft = smoothstep(.50,.62,fbm(q * vec3(5.,8.,5.) + vec3(0., -uTime * .05, 3.))), top = smoothstep(.10, .0, uFill - vB.x) * step(uFill, .995);
  float t = clamp(uHeat * (1.03 - (.10 + .12 * uHeat) * skin) - (.03 + .06 * uHeat * uHeat) * raft - .20 * (1. - smoothstep(.0,.75,face)) + .16 * top - .10 * (1.-uHeat) * vB.x, 0., 1.);
  totalEmissiveRadiance += hot(t) * smoothstep(.02,.2,uHeat);
}`)
      .replace('#include <opaque_fragment>', `
  // The raised faces are rubbed bright, so whatever the bell reflects there, the words can be read.
  if (gText > .01) { float lum = dot(outgoingLight, vec3(.3,.6,.1)), fresh = 1. - smoothstep(.04,.3,uAge); outgoingLight += vec3(.62,.47,.28) * gText * fresh * (1. - smoothstep(.0,.62,lum)) * (1. - smoothstep(.0,.2,uHeat)); }
  outgoingLight *= 1. - .30 * gGround * (1. - gText) * (1. - smoothstep(.04,.3,uAge));
  // Where a partial has no motion: sand would gather here.
  if (uNodes > .001) { int k = int(uSolo + .5); float th = atan(vP.x, vP.z) - 1.5707963, m = 2., n = 0.;
${M.map((m, k) => `  if (k == ${k}) { m = ${m}.; n = ${NODE[k].toFixed(2)}; }`).join('\n')}
  // Distance to the nearest still point along the metal, so every line is the same width whatever the slope.
  float a = shapeAt(n, vB.x), da = (shapeAt(n, vB.x + .01) - a) / (.01 * uHeight), c = cos(m * th), f = a * c;
  float slope = length(vec2(da * c, a * m * sin(m * th) / max(length(vP.xz), 1e-3))), away = abs(f) / max(slope, 1e-3) / uRadius;
  // Dry sand shaken off everything that moves and left where nothing does: thick on the line, thinning to single grains.
  vec3 q = vP / uRadius; float heap = exp(-away * away / .00042), stray = exp(-away * away / .0042) * .42;
  float grain = vnoise(q * 210.), clump = vnoise(q * 38.); float sand = smoothstep(.10, .20, (heap + stray * clump) - grain * (1. - heap * .82)) * (1. - smoothstep(.80,.88,vB.x)) * uNodes;
  float lit = clamp(dot(normal, normalize(vec3(-.45,.55,.70))) * .55 + .55, 0., 1.);
  outgoingLight *= mix(1., .42 + .75 * min(1., abs(f) * 1.7), uNodes * .85);   // the metal shows how far it moves
  outgoingLight = mix(outgoingLight, vec3(.86,.92,.84) * lit * (.62 + .5 * vnoise(q * 330.)) * (.75 + .25 * heap), sand); }
  // The inside gets less sky the deeper you look.
  if (gIn > .5) outgoingLight *= mix(1., .05 + .30 * smoothstep(.16, .0, vB.x), 1. - uTurned);
#include <opaque_fragment>`)
      // Green salts are chalk, not metal: they take the wall's own colours, so in the end the two agree.
      .replace('#include <dithering_fragment>', `
  if (gPat > .001) { float th = atan(vP.x, vP.z), yq = vP.y / uRadius; vec3 q = vP / uRadius;
    float runs = fbm(vec3(th * 7., yq * .8, 1.)), cloud = fbm(q * 2.2 + 4.), fine = vnoise(q * vec3(80.,36.,80.));
    vec3 c = mix(vec3(.455,.640,.555), vec3(.600,.755,.675), smoothstep(.25,.75, cloud * .5 + runs * .5)); c = mix(c, vec3(.760,.870,.805), smoothstep(.52,.80, runs) * .7);
    float end = smoothstep(.72, 1., uAge), sh = .60 + .50 * clamp(dot(normal, normalize(vec3(-.45,.45,.78))), 0., 1.);
    c *= mix(sh, mix(sh, 1., .55), end) * (.955 + .07 * fine); if (gIn > .5) c *= .32;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, c, gPat); }
#include <dithering_fragment>`);
  };
  mat.customProgramCacheKey = () => `bronze ${far}`;
  return mat;
}
