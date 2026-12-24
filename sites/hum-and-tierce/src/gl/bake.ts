// Two surfaces painted once, at load, in full floating point: wet loam with chopped straw in it, and a planed oak board.
// Each is a pair of textures: relief (normal x, normal y, height, straw or pore) and tint (tone, stones, crack or ring, grit).
import * as THREE from 'three';

const COMMON = /* glsl */ `
precision highp float; varying vec2 vUv; uniform float uKind;
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gn(vec2 p){ vec2 i = floor(p), f = p - i, u = f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(h2(i + o) * 2. - 1., f - o)
  return mix(mix(G(vec2(0,0)), G(vec2(1,0)), u.x), mix(G(vec2(0,1)), G(vec2(1,1)), u.x), u.y); }
float fb(vec2 p){ float s = 0., a = .5; mat2 m = mat2(.8,.6,-.6,.8); for (int i = 0; i < 6; i++) { s += a * gn(p); p = m * p * 2.03 + 11.7; a *= .5; } return s; }
// Cut stalks: every cell may hold one, at its own angle, length and bend. Returns height of the stalk, and its number.
vec2 straw(vec2 p, float cell, float wide, float chance, float swing){
  vec2 g = floor(p / cell), best = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = g + vec2(x, y), r = h2(c + 3.1), t = h2(c + 17.7); if (r.x > chance) continue;
    float a = (t.x - .5) * swing + (t.y > .82 ? 1.2 : 0.), len = cell * (.28 + .62 * r.y); vec2 q = p - (c + .2 + .6 * h2(c + 9.)) * cell;
    q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y += (t.y - .5) * 1.6 * q.x * q.x / cell; float w = wide * (.6 + .8 * r.y);
    float d = length(vec2(max(abs(q.x) - len * .5, 0.), q.y)) / w, h = sqrt(max(0., 1. - d * d)) * (.55 + .45 * t.x); if (h > best.x) best = vec2(h, .2 + .8 * h1(c)); }
  return best; }
// Stones of uneven size, some proud and some fallen out.
vec2 stones(vec2 p, float cell, float chance){
  vec2 g = floor(p / cell); float up = 0., down = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = g + vec2(x, y), r = h2(c + 41.); if (r.x > chance) continue;
    vec2 q = p - (c + .15 + .7 * h2(c + 23.)) * cell; float a = r.y * 6.28; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y *= 1.25 + r.y * .6;
    float R = cell * (.10 + .20 * h1(c + 5.)), d = length(q) / R * (1. + .35 * gn(q / R * 1.7 + c)); float b = 1. - smoothstep(.55, 1.05, d); if (h1(c + 77.) > .38) up = max(up, b * R); else down = max(down, b * R); }
  return vec2(up, down) / cell; }
float gStraw, gStone, gCrack;
float loam(vec2 p){
  float lumps = fb(p * 3.1) * .60 + fb(p * 9.) * .20;
  // The board leaves long shallow sweeps along its path, never quite level, with a ridge where it lifted.
  vec2 s = vec2(p.x * .9, p.y * 7. + 1.3 * gn(p * 1.4) + .5 * gn(p * vec2(4., 2.))); float sweep = gn(s) * .30 + gn(s * vec2(2.2, 3.1) + 5.) * .16, lift = pow(abs(gn(s * .8 + 9.)), .5);
  vec2 a = straw(p, .105, .0022, .62, 1.5), b = straw(p + 4.3, .062, .0015, .55, 2.6), c = straw(p * 1. + 9.1, .19, .0030, .42, 1.1);
  gStraw = max(max(a.x * step(.05, a.x) * a.y, b.x * b.y), c.x * c.y); float buried = smoothstep(-.28, .10, gn(p * 6. + 2.)); gStraw *= buried;
  vec2 k = stones(p, .085, .34), l = stones(p + 7., .036, .30); gStone = max(k.x * 4., l.x * 4.);
  gCrack = 0.;
  float grit = gn(p * 95.) * .008 + gn(p * 190.) * .0022;
  return lumps * .070 + sweep * .040 - lift * .010 + gStraw * .0070 + k.x * .055 - k.y * .075 + l.x * .030 - l.y * .036 + grit; }
float oak(vec2 p){
  // Two planks. The rings of the tree, cut lengthways: straight at the edge of a plank, cathedral arches in the middle of it.
  float plank = step(.52 + .003 * gn(vec2(p.y * 3., 1.)), p.x); vec2 q = p + plank * vec2(3.7, 1.9); float mid = q.x - (plank > .5 ? 4.35 : .24);
  float ring = mid * mid * 9. + q.y * .16 + .055 * fb(q * vec2(2.2, .8)) + .012 * gn(q * vec2(14., 1.6)); float r = ring * 26., f = fract(r), late = smoothstep(.35, .93, f) * (1. - smoothstep(.93, 1., f));
  float pore = 0.; for (int i = 0; i < 2; i++) { vec2 e = (q + vec2(.004 * gn(q * vec2(3., 2.)), 0.)) * vec2(230. + 90. * float(i), 13. + 5. * float(i)) + float(i) * 31.; e.y += h1(vec2(floor(e.x), 7.)) * 17.; vec2 c = floor(e); e = fract(e) - .5; float on = step(h1(c), .34 * (1. - late)); pore = max(pore, on * (1. - smoothstep(.18, .42, length(e * vec2(1., .9))))); }
  gStraw = pore; gStone = late; gCrack = 1. - smoothstep(.0012, .0030, abs(p.x - .52 - .003 * gn(vec2(p.y * 3., 1.))));
  float saw = gn(q * vec2(5., 90.)) * .0016;
  return -pore * .0035 + late * .0014 + saw + fb(q * 2.) * .012 - gCrack * .02 + gn(q * vec2(120., 8.)) * .0011; }
// The loam has to go right round the bell, so the last strip of the square melts into the strip before its first: it repeats
// with no seam, and no mirror. gTone goes along with it.
float gTone; const float T = 1.25, E = .20;
float one(vec2 p){ float h = loam(p); gTone = fb(p * 2.3 + 3.); return h; }
float height(vec2 p){
  if (uKind > .5) { gTone = fb(p * vec2(9., 1.2) + 3.); return oak(p); }
  p = mod(p, T); vec2 w = smoothstep(T - E, T, p), o = p - T; float h = one(p); vec4 a = vec4(h, gStraw, gStone, gTone);
  if (w.x > 0.) { h = one(vec2(o.x, p.y)); a = mix(a, vec4(h, gStraw, gStone, gTone), w.x); }
  if (w.y > 0.) { h = one(vec2(p.x, o.y)); vec4 b = vec4(h, gStraw, gStone, gTone); if (w.x > 0.) { h = one(o); b = mix(b, vec4(h, gStraw, gStone, gTone), w.x); } a = mix(a, b, w.y); }
  gStraw = a.y; gStone = a.z; gTone = a.w; return a.x; }
`;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** Side of the painted square, in lip radii. */
export const TILE = 1.25;

export interface Surface { relief: THREE.Texture; tint: THREE.Texture }
export function bakeSurface(r: THREE.WebGLRenderer, kind: 'loam' | 'oak', size = 1024): Surface {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), cam = new THREE.Camera(), was = r.getRenderTarget(); quad.frustumCulled = false; scene.add(quad);
  const wrap = kind === 'loam' ? THREE.RepeatWrapping : THREE.MirroredRepeatWrapping;
  const pass = (main: string) => {
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: wrap, wrapT: wrap, anisotropy: 8 });
    const m = new THREE.ShaderMaterial({ uniforms: { uKind: { value: kind === 'loam' ? 0 : 1 } }, vertexShader: VERT, fragmentShader: `${COMMON}\nvoid main(){ vec2 p = vUv * ${TILE.toFixed(3)}; ${main} }`, depthTest: false, depthWrite: false, toneMapped: false });
    quad.material = m; r.setRenderTarget(t); r.render(scene, cam); m.dispose(); return t.texture;
  };
  const e = (TILE / size).toFixed(7), k = kind === 'loam' ? '1.0' : '2.6';
  const relief = pass(`float h = height(p), st = gStraw; vec2 g = vec2(height(p + vec2(${e}, 0.)) - height(p - vec2(${e}, 0.)), height(p + vec2(0., ${e})) - height(p - vec2(0., ${e}))) / (2. * ${e}); g *= ${k}; g /= sqrt(1. + dot(g, g)); gl_FragColor = vec4(g * .5 + .5, clamp(h * 6. + .5, 0., 1.), st);`);
  const tint = pass(`height(p); gl_FragColor = vec4(clamp(.5 + gTone * 1.1, 0., 1.), clamp(gStone, 0., 1.), gCrack, h1(floor(p * 900.)));`);
  r.setRenderTarget(was); quad.geometry.dispose(); return { relief, tint };
}
