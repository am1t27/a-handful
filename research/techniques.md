# Technical notes for the five sites

Checked 23 Dec 2026. Evidence tags: **[src]** read from a linked source or `npm view`, **[tested]** checked on this machine, **[untested]** my own design, estimate or memory; verify before relying on it. GLSL blocks are WebGL2 (`#version 300 es`) fragment or vertex bodies without the version line; `// @stage` marks which.

**Test status.** All GLSL blocks compile in Chrome on this M2 (ANGLE Metal) [tested]; they were not linked into programs or judged visually. The TypeScript, Python, Playwright and shell snippets were not run.

**Using the GLSL in three.** The blocks declare precision, `position`, matrices and `cameraPosition` themselves, so use `RawShaderMaterial` with `glslVersion: THREE.GLSL3` (which adds the version line). `ShaderMaterial` injects its own declarations and will fail with redefinition errors.

---

## 1. Versions and licences

| Package | Version | Licence | Notes |
|---|---|---|---|
| three | 0.188.0 | MIT | [src] |
| gsap | 3.15.1 | GSAP Standard "no charge" | [src] |
| lenis | 1.3.32 | MIT | [src] |
| vite | 8.4.5 | MIT | Node `^20.19 \|\| >=22.12` [src]; Rolldown based [untested] |
| typescript | 7.1.2 | Apache-2.0 | Native compiler line. Check that any tool using the TS JS API supports 7; pin 6.x for that tool if not [untested] |
| @gltf-transform/cli | 4.5.1 | MIT | Node >=20 [src] |
| playwright-core | 1.66.1 | Apache-2.0 | Node >=20 [src] |

Local machine: Apple M2, macOS 27.2.1, Node 24.24, Python 3.13 present, Google Chrome installed, no Blender.app in /Applications.

**GSAP** ([licence](https://gsap.com/community/standard-license/), [announcement](https://webflow.com/blog/gsap-becomes-free)) [src]: free including commercial use, and all former club plugins ship in the public `gsap` package (SplitText, MorphSVG, DrawSVG, Draggable, Inertia, Flip, Observer, ScrollSmoother, ScrambleText, Physics2D, MotionPath). Not open source. Prohibited without written consent: use inside no-code visual animation builders that compete with Webflow, reverse engineering to build competing products, removing notices. Five marketing sites are fine.

```ts
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
gsap.registerPlugin(SplitText, Draggable, InertiaPlugin, MorphSVGPlugin);
```

**three r180 to r188 breaking changes that matter here** ([migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide)) [src]
- `PCFSoftShadowMap` removed; `PCFShadowMap` is now soft.
- `Clock` deprecated, use `Timer`. `RGBELoader` is now `HDRLoader`.
- r188: `AmbientLight` and `HemisphereLight` now add specular to standard/physical materials. This changes both wet asphalt and matte paper; lower intensity if you also use an environment map.
- r188: `SSRPass`, SAO/SSAO/GTAO passes, `TAARenderPass`, `GammaCorrectionShader` removed (use `OutputPass`; `GTAONode` is the WebGPU route).

---

## 2. Wet street seen from above

References: Lagarde [2b ripples](https://seblagarde.wordpress.com/2013/01/03/water-drop-2b-dynamic-rain-and-its-effects/), [3b wet surfaces](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/). The code below is written fresh from the ideas.

### 2.1 Ripples and puddle PBR blend
Lagarde [src]: per drop, `frac = fract(time + seed)`, the ring is a windowed sine travelling outwards, faded by `1 - frac` and by distance; four layers with different time scales fade in with rain intensity. Wet surface: darken diffuse by porosity (down to 0.2), raise gloss; puddle: normal to flat, F0 0.02, roughness near 0.

```glsl
// @stage fragment
precision highp float;
uniform float uTime, uRain, uWet;
in vec2 vWorld;               // world xz
out vec4 outColor;

vec3 hash3(vec2 p){
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
// returns a normal-space xy slope from one layer of drops
vec2 rippleLayer(vec2 p, float t){
  vec2 cell = floor(p), f = fract(p), slope = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec3 h = hash3(cell + o);
    float age = fract(t + h.z);
    vec2 d = f - o - h.xy;
    float r = length(d);
    float x = (r - age) * 18.0;                        // ring radius grows 0..1 cell
    float win = 1.0 - smoothstep(0.0, 3.14159, abs(x));
    float amp = sin(x * 2.0) * win * (1.0 - age) * (1.0 - age);
    slope += (r > 1e-4 ? d / r : vec2(0.0)) * amp;
  }
  return slope;
}
vec2 ripples(vec2 p){
  vec2 s = vec2(0.0);
  s += rippleLayer(p * 1.00,        uTime * 1.60) * clamp(uRain * 4.0,       0.0, 1.0);
  s += rippleLayer(p * 1.17 + 19.1, uTime * 1.36) * clamp(uRain * 4.0 - 1.0, 0.0, 1.0);
  s += rippleLayer(p * 0.91 + 7.3,  uTime * 1.49) * clamp(uRain * 4.0 - 2.0, 0.0, 1.0);
  return s;
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash3(i).x,               hash3(i + vec2(1,0)).x, f.x),
             mix(hash3(i + vec2(0,1)).x,   hash3(i + vec2(1,1)).x, f.x), f.y);
}
void main(){
  float height = vnoise(vWorld * 0.35) * 0.7 + vnoise(vWorld * 1.7) * 0.3;
  float puddle = 1.0 - smoothstep(uWet * 0.6 - 0.08, uWet * 0.6 + 0.02, height); // low spots fill first
  float wet = clamp(uWet + puddle, 0.0, 1.0);

  vec3 albedo = vec3(0.16);  float rough = 0.85;       // replace with texture samples
  vec3 nDry = vec3(0.0, 0.0, 1.0);                     // tangent space, from normal map
  float porosity = 0.8;
  albedo *= mix(1.0, mix(1.0, 0.2, porosity), wet);
  rough = mix(rough, rough * 0.4, wet);
  rough = mix(rough, 0.03, puddle);

  vec2 s = ripples(vWorld * 2.5) * mix(0.15, 0.6, puddle);
  vec3 n = normalize(mix(nDry, vec3(0.0, 0.0, 1.0), puddle) + vec3(s, 0.0));
  outColor = vec4(albedo + n * 0.001 + rough * 0.001, 1.0); // demo output only
}
```
Three integration: patch `MeshStandardMaterial.onBeforeCompile`, editing after `#include <map_fragment>` (diffuseColor), `<roughnessmap_fragment>` (roughnessFactor) and `<normal_fragment_maps>`. The demo's `n` is z-up tangent space; on a ground plane the world normal is `normalize(vec3(s.x, 1.0, s.y))`, then transform it by `viewMatrix` for `normal`. Performance: 3 layers x 9 taps = 27 hashes per pixel; on phones bake ripples into a 512 tileable normal render target once per frame and sample it twice [untested].

### 2.2 Fake reflections [untested, geometry is derived]
- **Straight top-down:** true planar reflections of canopies sit hidden under the canopies. What reads as "wet" is lights: neon signs, shop windows, lamps as emissive sprites on the ground, smeared along one axis and distorted by the ripple slope. `uv = worldXZ + slope * k`.
- Ground position of the reflection of a light at (x, H, z), perspective camera at height C: `p = L.xz + (cam.xz - L.xz) * H / (C + H)`.
- Orthographic camera with view direction d (d.y < 0): `p = L.xz - d.xz * H / abs(d.y)`.
- **Long lens tilted 15 to 35 degrees off vertical:** render mirrored instances (`scale.y = -1`, flipped `side`) into a quarter-res target and sample it in screen space with `uv + slope * 0.02`, blurred by mip level from roughness, weighted by `puddle * (F0 + (1-F0)*pow(1-NdotV,5))`. `three/addons/objects/Reflector.js` does the planar version for you.
- Art-direct the Fresnel: from above, physical F is about 0.02, so push it to 0.08 to 0.2.

### 2.3 Soft contact shadows for instanced canopies [untested]
Cheapest and best looking: one `InstancedMesh` of ground quads sharing instance matrices, offset by `-sunDir.xz / sunDir.y * height`, drawn with `depthWrite:false`, `transparent:true`, `polygonOffset`.
```glsl
// @stage fragment
precision highp float;
uniform float uHeight, uRadius, uStrength;
in vec2 vUv;
out vec4 outColor;
void main(){
  float r = length(vUv * 2.0 - 1.0) * 1.35;      // quad is 1.35x the canopy
  float soft = 0.08 + uHeight * 0.18;            // higher canopy, wider penumbra
  float a = 1.0 - smoothstep(uRadius - soft, uRadius + soft, r);
  outColor = vec4(0.0, 0.0, 0.0, a * uStrength / (1.0 + uHeight * 0.4));
}
```

### 2.4 Rain streaks seen from above [untested]
Each instance is a segment from `head` to `head - velocity * shutter`, billboarded around its own axis. Drops fall along -y (away from a top camera); with a perspective camera they converge toward the screen centre, which sells the height. Add wind so they stay visible near the centre. Orthographic cameras need the wind tilt or streaks collapse to dots.
```glsl
// @stage vertex
precision highp float;
uniform mat4 projectionMatrix, viewMatrix;
uniform vec3 cameraPosition, uWind;
uniform float uTime, uTop;
in vec3 position;        // quad: x in [-0.5,0.5], y in [0,1]
in vec4 aSeed;           // xz spawn, phase, speed
out float vFade;
void main(){
  vec3 vel = vec3(uWind.x, -aSeed.w, uWind.z);
  float life = uTop / aSeed.w;
  float t = fract(uTime / life + aSeed.z) * life;
  vec3 head = vec3(aSeed.x, uTop, aSeed.y) + vel * t;
  vec3 axis = normalize(vel);
  vec3 cr = cross(axis, cameraPosition - head);
  vec3 side = length(cr) > 1e-4 ? normalize(cr) : vec3(1.0, 0.0, 0.0); // streak aimed at camera
  vec3 p = head - vel * 0.03 * position.y + side * position.x * 0.012;
  vFade = (1.0 - position.y) * smoothstep(0.0, 0.3, head.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
```
When a drop reaches y = 0, spawn a splash ring at the same xz (same formula in a second instanced draw).

### 2.5 Droplets flung from a spinning canopy [untested]
Release point on the rim at angle `a`: velocity = tangential `omega * R` plus a little radial, then ballistic. Spin axis +y, angle increasing from +x toward -z.
- `p0 = c + R*(cos a, 0, -sin a)`
- `v0 = omega*R*(-sin a, 0, -cos a) + 0.25*omega*R*(cos a, 0, -sin a)`
- `p(t) = p0 + v0*t + 0.5*g*t^2`

Use canopy angle at release time (`theta(t_now - age)`) so drops leave spiral trails. Emission rate and visibility proportional to `omega^2 * waterOnCanopy`.

---

## 3. Physarum in WebGL2

Refs: Jones 2010 [Artificial Life 16(2)](https://uwe-repository.worktribe.com/output/980579), Jones [chapter, arXiv 1511.05774](https://arxiv.org/pdf/1511.05774), [Jones 2011 parameters and food](https://uwe-repository.worktribe.com/output/985963), [Sage Jenson](https://cargocollective.com/sagejenson/physarum), [Bleuje's 36 Points explanation](https://bleuje.com/physarum-explanation/). Jenson's code and Bleuje's article are **CC BY-NC-SA 3.0**: do not copy them into a commercial site. The shaders below are written fresh.

### 3.1 Model and parameters
Per step: sense the trail at FL, F, FR (distance SO, angle SA); if F is highest keep heading; if F is lowest turn randomly by RA; else turn toward the higher side; move SS; deposit; 3x3 mean diffuse; multiply by decay.

| Preset | SA | RA | SO (px) | Population | Behaviour and source |
|---|---|---|---|---|---|
| Restless, branching network | 22.5 | 45 | 9 | 15% of cells (200x200) | gaps close, then new branches sprout indefinitely [src, 2011] |
| Condensing minimal mesh | 45 | 45 | 9 | not stated | no branching; keeps simplifying toward a hexagon-like minimal net (periodic edges) [src, 2011] |
| Food-linked minimal tree | 60 | 60 | 7 | 4000 agents | chapter, fig. 4 [src] |
| Sheet with vacancy islands | 45 | 45 | 9 to 38 | 20% | absorbing edges condense to a solid mass [src, 2011] |

For a network that stays put, use food nodes plus low RA; without food the 45/45 net keeps thinning out [untested for your sizes].
Behaviour [src, 2011 paper]: RA < SA strengthens contraction; RA > SA causes branching; larger SO gives coarser meshes.
Common starting values for the rest (SS 1 px, decay factor 0.9, deposit 5) are recalled from reimplementations, not read from a source [untested]. Jenson's distinctive look makes SA, RA, SO, SS functions of the sensed value: `p1 + p2 * pow(x, p3)` [src].

Stability tips [untested]: keep density 5 to 20% of cells for thin transport networks; keep SO > SS; keep exposure invariant to agent count with `deposit = targetMean * (1 - k) / (k * agentsPerCell)` where k is the decay factor (from the equilibrium `T = (T + D*rho) * k`). A million agents on 1024x1024 is about 95% density: expect a sheet, not a network. Use a trail of 2048x2048 or larger for that count (about 24%) and rescale deposit.

**Food** [src, 2011 paper]: sources are written into the same diffusing lattice, weighted by strength, so agents are drawn by the gradient; damping keeps the gradient steep. The paper tested node projection weights 0.005, 0.05, 0.5 and 5 (arbitrary units, so relative to its deposit): 0.005 was too weak to hold paths at SO 5 (wandering, serpentine routes); high weights pin paths to nodes, widen their influence and can unzip nearby Steiner junctions [src, 2011]. Add food in the diffuse pass every step. Mouse/touch = a temporary food source; a repellent = subtract and clamp at 0.

### 3.2 Textures and fallbacks
- Agent state: **RGBA32F**, NEAREST, ping-pong, `xy` in texels, `z` heading. Do not use half float for positions: near 1.0 the step is about 1/2048, which quantizes 1 px moves.
- Trail: **RGBA16F** (or R16F), additive deposit with `blendFunc(ONE, ONE)`, ping-pong for diffusion, wrap REPEAT.
- WebGL2 needs `EXT_color_buffer_float` to render to float. If absent, `EXT_color_buffer_half_float` covers the trail; for agents fall back to an `RGBA32UI` target with `floatBitsToUint` (core WebGL2). Blending into 32F needs `EXT_float_blend`, missing on iOS, another reason to deposit into 16F. Linear filtering of 16F is core; 32F needs `OES_texture_float_linear`. ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float), [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=247240)) Check `checkFramebufferStatus` at start-up.

Agent update:
```glsl
// @stage fragment
precision highp float;
precision highp sampler2D;
uniform sampler2D uState, uTrail;
uniform vec2 uSize;                 // trail size in texels
uniform float uSA, uRA, uSO, uSS;   // radians, radians, px, px
uniform uint uFrame;
out vec4 outState;

float rnd(uvec2 p){
  uint h = p.x * 1597334677u ^ p.y * 3812015801u ^ uFrame * 2798796415u;
  h *= 1597334677u; h ^= h >> 16;
  return float(h & 0xffffu) / 65535.0;
}
float sense(vec2 p, float a){
  return texture(uTrail, (p + vec2(cos(a), sin(a)) * uSO) / uSize).r;
}
void main(){
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(uState, id, 0);
  float a = s.z;
  float l = sense(s.xy, a + uSA), f = sense(s.xy, a), r = sense(s.xy, a - uSA);
  if (f < l && f < r)      a += rnd(uvec2(id)) < 0.5 ? uRA : -uRA;
  else if (l > r && l > f) a += uRA;
  else if (r > l && r > f) a -= uRA;
  vec2 p = mod(s.xy + vec2(cos(a), sin(a)) * uSS, uSize);
  outState = vec4(p, mod(a, 6.28318530718), s.w);
}
```
Deposit (draw `gl.POINTS`, count = agents, no attributes):
```glsl
// @stage vertex
precision highp float;
precision highp sampler2D;
uniform sampler2D uState;
uniform vec2 uSize;
void main(){
  int w = textureSize(uState, 0).x;
  vec4 s = texelFetch(uState, ivec2(gl_VertexID % w, gl_VertexID / w), 0);
  gl_Position = vec4(s.xy / uSize * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}
```
```glsl
// @stage fragment
precision highp float;
uniform float uDeposit;
out vec4 outColor;
void main(){ outColor = vec4(uDeposit, 0.0, 0.0, 1.0); }
```
Diffuse, decay, food:
```glsl
// @stage fragment
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail, uFood;
uniform float uDecay, uFoodGain;
out vec4 outColor;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), n = textureSize(uTrail, 0);
  float sum = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    sum += texelFetch(uTrail, (p + ivec2(x, y) + n) % n, 0).r;
  float food = texelFetch(uFood, p, 0).r * uFoodGain;
  outColor = vec4(sum / 9.0 * uDecay + food, 0.0, 0.0, 1.0);
}
```

### 3.3 Wet, raised organism shading [untested]
Treat a blurred trail as a height field: compress, take gradient, light it, add tight speculars and a thickness tint.
```glsl
// @stage fragment
precision highp float;
precision highp sampler2D;
uniform sampler2D uTrail;
uniform vec2 uTexel;
uniform float uExposure;
in vec2 vUv;
out vec4 outColor;
float H(vec2 uv){ return 1.0 - exp(-texture(uTrail, uv).r * uExposure); }
void main(){
  vec2 e = uTexel * 1.5;
  float h  = H(vUv);
  vec2 g = vec2(H(vUv + vec2(e.x, 0)) - H(vUv - vec2(e.x, 0)),
                H(vUv + vec2(0, e.y)) - H(vUv - vec2(0, e.y)));
  vec3 n = normalize(vec3(-g * 3.0, 1.0));
  vec3 l = normalize(vec3(-0.5, 0.6, 0.6));
  vec3 hv = normalize(l + vec3(0, 0, 1));
  float body = smoothstep(0.03, 0.25, h);
  float spec = pow(max(dot(n, hv), 0.0), 90.0) * body;
  float shadow = smoothstep(0.03, 0.4, H(vUv + vec2(0.006, -0.008))) * (1.0 - body);
  vec3 agar = vec3(0.90, 0.88, 0.80) * (1.0 - 0.25 * shadow);
  vec3 slime = mix(vec3(0.85, 0.62, 0.05), vec3(1.0, 0.86, 0.25), h) * (0.45 + 0.65 * max(dot(n, l), 0.0));
  vec3 col = mix(agar, slime, body) + spec * 0.8;
  outColor = vec4(col, 1.0);
}
```

### 3.4 Performance budgets (starting points, [untested]; Jenson reports 5 to 10 M on a GTX 1070 [src])
| Device | Trail | Agent state | Density | Steps/frame |
|---|---|---|---|---|
| M2 laptop | 1024x1024 | 512x256 (131k) | 12.5% | 1 to 2 |
| M2, large | 2048x2048 | 1024x1024 (1M) | 25% | 1 |
| Recent phone | 512x512 | 256x128 (32k) | 12.5% | 1 |
Measure with `EXT_disjoint_timer_query_webgl2` and scale the state texture.

---

## 4. Pop-up book mechanics

Background: O'Rourke, [Pop-Up Geometry](https://www.cambridge.org/core/books/abs/popup-geometry/parallel-folds/47EC149622BF66F3A762B62FF53066A4) (Cambridge 2022). The three formulas below are derived here; a numeric sweep in Python checked panel lengths, angles and the open and closed limits [tested].

Frame: spine = +y. θ = opening angle (0 closed, π open flat). Page directions from the spine `u1 = (-sin θ/2, 0, cos θ/2)`, `u2 = (sin θ/2, 0, cos θ/2)`; z is up. Let `s = sin θ/2`, `c = cos θ/2`.

- **Parallel box / step** (glued at distance a on page 1, b on page 2; parallelogram): apex `P = a*u1 + b*u2`. Panel from `a*u1` to P has length b and stays parallel to u2. Flat at both 0 and π; fully erect at π/2 (the classic 90 degree card).
- **Tent** (180 degree; feet at distance d on each page, arm length L ≥ d): apex on the symmetry plane at height `h = d*c + sqrt(L² - d²s²)`. Open: `sqrt(L² - d²)`; closed: `d + L` (make sure it stays inside the page: d + L ≤ page width).
- **V-fold:** α = angle on the page between spine and glue line, β = angle on the panel between glue line and centre fold (both creases meet the spine at one point). Centre fold elevation from spine φ solves `cos α cos φ + sin α cos(θ/2) sin φ = cos β`:
  `A = cos α; B = sin α * c; φ = atan2(B, A) + acos(cos β / hypot(A, B))`
  Closed: φ = α + β. Open: φ = acos(cos β / cos α). Needs β ≥ α (β > α to stand).

```ts
type V3 = [number, number, number];
export function vfold(theta: number, alpha: number, beta: number) {
  const c = Math.cos(theta / 2), s = Math.sin(theta / 2);
  const A = Math.cos(alpha), B = Math.sin(alpha) * c;
  const phi = Math.atan2(B, A) + Math.acos(Math.min(1, Math.cos(beta) / Math.hypot(A, B)));
  const fold: V3 = [0, Math.cos(phi), Math.sin(phi)];
  const glue = (side: -1 | 1): V3 => [side * Math.sin(alpha) * s, Math.cos(alpha), Math.sin(alpha) * c];
  return { fold, glueL: glue(-1), glueR: glue(1), phi };
}
```
**Nesting** (a child fold on a parent V-fold) [tested for frame and closure]. Mount it in a concave crease so it is visible: use a glue line `g` as the child's spine, with the parent page outside it and the parent panel as the child's two pages. (Using the parent's centre ridge puts the child inside the parent, hidden.)
```ts
const dot = (a: V3, b: V3) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const add = (a: V3, b: V3, k = 1): V3 => [a[0]+k*b[0], a[1]+k*b[1], a[2]+k*b[2]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0]/l, a[1]/l, a[2]/l]; };
const cross = (a: V3, b: V3): V3 => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

export function childFrame(theta: number, alpha: number, beta: number, side: -1 | 1) {
  const p = vfold(theta, alpha, beta);
  const g = side < 0 ? p.glueL : p.glueR;
  const u: V3 = [side * Math.sin(theta / 2), 0, Math.cos(theta / 2)];          // parent page
  const wPage = add([0, -Math.sin(alpha), 0], u, Math.cos(alpha));             // in page, away from spine
  const wPanel = unit(add(p.fold, g, -dot(p.fold, g)));                        // in panel, toward its fold
  const childTheta = Math.min(Math.acos(Math.max(-1, Math.min(1, dot(wPage, wPanel)))), Math.PI - 1e-3);
  const y = g, z = unit(add(wPage, wPanel)), x = cross(y, z);
  return { theta: childTheta, x, y, z };                                       // call vfold() in this basis
}
```
The child is closed when the parent is closed. In Three, `new Matrix4().makeBasis(x, y, z)` gives the child group's quaternion. Model each layer as hinge `Group`s and set one quaternion per panel; never tween vertices independently, or paper stretches. All parts of one mechanism share the parent θ; stagger only separate spreads.

### Paper rendering in Three.js [untested]
- Thickness: `ExtrudeGeometry` from `SVGLoader` shapes with depth about 0.004 of page width and a lighter edge material; or two planes plus an edge strip. Offset stacked layers by 1 to 2 thicknesses to avoid z-fighting.
- Die-cut shapes: `alphaTest: 0.5`, plus `customDepthMaterial` with the same `alphaMap` so shadows match.
- Translucency: in `onBeforeCompile` add `albedo * backLight * pow(max(dot(-N, L), 0.0), 1.5) * 0.35`; `MeshPhysicalMaterial.transmission` is too costly for this.
- Grain: tiling normal map + roughness 0.9, slight albedo noise. Mind the r188 ambient specular change.
- Shadows: start with `PCFShadowMap` and `shadow.radius`, tight shadow camera, `normalBias` about 0.02 world units. `VSMShadowMap` blurs wider (`radius`, `blurSamples`) but every receiver also casts and thin stacked sheets light-bleed. r188 PCF uses `sampler2DShadow` (hardware compare), so **old PCSS chunk patches no longer apply** [src: shader chunk]; a PCSS blocker search would need `BasicShadowMap` (plain `sampler2D` depth) and your own shader.
- Crease AO: fake it with a UV-gradient darkening along hinges whose strength is `1 - θ/π`. Bake Blender AO only for static parts.

---

## 5. Parametric bell

### 5.1 Geometry
Handles (r, y) from lip to crown, sampled with `new THREE.SplineCurve(points).getPoints(n)` (Catmull-Rom). Build once with `new LatheGeometry(profile, segments)`, then rewrite in place. r188 `LatheGeometry` computes its own analytic normals from the profile [src]; `computeVertexNormals()` leaves a seam, so recompute from the profile tangent:
```ts
export function updateLathe(geo: THREE.LatheGeometry, pts: THREE.Vector2[], segments: number) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pts.length;
  for (let j = 0; j < n; j++) {
    const a = pts[Math.max(j - 1, 0)], b = pts[Math.min(j + 1, n - 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nr = (b.y - a.y) / len, ny = -(b.x - a.x) / len; // outward for a bottom-to-top profile
    for (let i = 0; i <= segments; i++) {
      const phi = (i / segments) * Math.PI * 2, s = Math.sin(phi), c = Math.cos(phi), k = i * n + j;
      pos.setXYZ(k, pts[j].x * s, pts[j].y, pts[j].x * c);
      nor.setXYZ(k, nr * s, ny, nr * c);
    }
  }
  pos.needsUpdate = nor.needsUpdate = true;
  geo.computeBoundingSphere();
}
```
For a real wall, make the profile a closed loop (outer surface up, inner surface down); duplicate the point at the sharp lip so it stays crisp.

### 5.2 Modal synthesis
Partial ratios relative to prime [src: [Wikipedia strike tone](https://en.wikipedia.org/wiki/Strike_tone), [Hibberts](https://www.hibberts.co.uk/the-musical-sound-quality-of-church-bells/)]: hum 0.5, prime 1.0, tierce 1.2 (ideal; minor third), quint 1.5, nominal 2.0. The strike note is heard near the prime, set mainly by nominal and the upper partials (virtual pitch) [src: [Hibberts](https://www.hibberts.co.uk/?p=701)]. Upper ratios, decay times, amplitudes and doublet split below are design values [untested]. Scaling a bell uniformly scales f as 1/size; mapping profile edits to ratios (waist, lip thickness) is artistic, not FEM.

```ts
const PARTIALS = [ // ratio, amp, T60 seconds, doublet split Hz
  [0.5, .35, 14, .4], [1.0, .5, 8, .7], [1.2, .45, 6, .9], [1.5, .25, 4, 0],
  [2.0, .7, 3.5, 1.3], [3.0, .25, 1.8, 0], [4.2, .2, 1.1, 0], [5.4, .12, .7, 0]] as const;

export function strike(ctx: BaseAudioContext, out: AudioNode, prime: number, vel = 0.8) {
  const t = ctx.currentTime;
  for (const [ratio, amp, t60, split] of PARTIALS) {
    for (const d of split ? [-split / 2, split / 2] : [0]) {   // doublet = slow beating
      const o = new OscillatorNode(ctx, { frequency: prime * ratio + d });
      const g = new GainNode(ctx, { gain: 0 });
      const a = amp * vel * (split ? 0.5 : 1) * 0.2;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.004, t60 / 6.91);        // time constant for -60 dB at T60
      o.connect(g).connect(out);
      o.start(t); o.stop(t + t60 * 1.2);
      o.onended = () => g.disconnect();
    }
  }
  const n = ctx.sampleRate * 0.06 | 0;                          // clapper noise
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.15));
  const src = new AudioBufferSourceNode(ctx, { buffer: buf });
  src.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency: prime * 6, Q: 0.8 }))
     .connect(new GainNode(ctx, { gain: 0.3 * vel })).connect(out);
  src.start(t);
}

export function impulse(ctx: BaseAudioContext, seconds = 3.5) {   // stone-room reverb
  const n = ctx.sampleRate * seconds | 0, buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      lp += (Math.random() * 2 - 1 - lp) * (0.9 - 0.75 * t);      // tail gets darker
      d[i] = lp * Math.exp(-6.91 * t) * Math.min(1, i / (ctx.sampleRate * 0.01));
    }
  }
  return buf;
}
// master chain: dry + (ConvolverNode{buffer: impulse(ctx)} -> wet gain 0.3) -> DynamicsCompressorNode -> destination
```
**Autoplay** ([MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)) [untested summary]: create or `resume()` the context inside a user activation (`click`, `keydown`, `pointerup`, `touchend`; on touch, `pointerdown` does not count). Check `ctx.state` on every strike, show a visible sound toggle, never require sound. iOS silent switch may mute Web Audio.

---

## 6. Typography in wind

### 6.1 Rendering choice
| Approach | Good for | Limits |
|---|---|---|
| DOM spans (SplitText) + `transform` | headlines, up to a few hundred glyphs; selectable | each glyph a layer only if needed; transforms are cheap |
| DOM + `font-variation-settings` per glyph | weight/width/slant deformation | relayout and re-rasterise every change; keep to tens of glyphs, quantise axes, give spans fixed `width` + `contain: layout paint` [untested limits] |
| Canvas 2D | many words, trails | no `fontVariationSettings` on the context; `ctx.fontStretch` is Chrome 99+, Firefox 117+, Safari preview only [src: BCD] |
| WebGL (MSDF atlas or outlines to instanced quads) | thousands of glyphs, shader bending | atlas per axis instance; interpolate between 2 or 3 baked weights [untested] |

Accessibility: keep the real text once for screen readers (SplitText `aria` option), and freeze under `prefers-reduced-motion`.

### 6.2 Google Fonts variable axes [src: fonts.google.com/metadata/fonts]; fonts are OFL (check each family)
| Family | wght | wdth | slnt | Other |
|---|---|---|---|---|
| Science Gothic | 100-900 | 50-200 | -10-0 | CTRS 0-85 |
| Roboto Flex | 100-1000 | 25-151 | -10-0 | opsz 8-144, GRAD -200-150, XTRA etc. |
| Google Sans Flex | 1-1000 | 25-151 | -10-0 | opsz, ROND |
| Recursive | 300-1000 | none | -15-0 | CASL, MONO, CRSV |
| Anybody (+ital) | 100-900 | 50-150 | | |
| Archivo (+ital) | 100-900 | 62-125 | | |
| Mona Sans (+ital) | 200-900 | 75-125 | | |
| Bricolage Grotesque | 200-800 | 75-100 | | opsz 12-96 |
| Fraunces (+ital) | 100-900 | | | SOFT, WONK, opsz 9-144 |
| Big Shoulders | 100-900 | | | opsz 10-72 |
| Shantell Sans (+ital) | 300-800 | | | BNCE, INFM, SPAC |
| Sofia Sans (+ital) | 1-1000 | | | |
| Nabla (colour font) | | | | EDPT 0-200, EHLT 0-24 |

`slnt` runs only negative to 0, so it leans one way. For gusts from the other side use `skewX()` or a shader shear. `GRAD` changes weight without changing advance width (no reflow).

### 6.3 Curl noise wind
`v = (∂ψ/∂y, -∂ψ/∂x)` for a scalar noise ψ; divergence-free, so letters swirl without clumping. Run it in TS for DOM glyphs (same maths) and spring each glyph: `a = k*(home - p) - c*vel + wind*drag`.
```glsl
// @stage fragment
precision highp float;
uniform float uTime;
in vec2 vUv;
out vec4 outColor;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),              hash(i+vec3(1,0,0)), f.x),
                 mix(hash(i+vec3(0,1,0)),  hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)),  hash(i+vec3(1,0,1)), f.x),
                 mix(hash(i+vec3(0,1,1)),  hash(i+vec3(1,1,1)), f.x), f.y), f.z);
}
vec2 curl(vec2 p, float t){
  const float e = 0.01;
  float dx = noise(vec3(p + vec2(e,0), t)) - noise(vec3(p - vec2(e,0), t));
  float dy = noise(vec3(p + vec2(0,e), t)) - noise(vec3(p - vec2(0,e), t));
  return vec2(dy, -dx) / (2.0 * e);
}
void main(){ outColor = vec4(curl(vUv * 4.0, uTime * 0.2) * 0.5 + 0.5, 0.0, 1.0); }
```

---

## 7. Scroll-driven animations and cross-document View Transitions

From MDN browser-compat-data 8.1.14 (17 Dec 2026) [src]:

| Feature | Chrome | Safari / iOS | Firefox |
|---|---|---|---|
| `animation-timeline`, `view-timeline` | 115 | 26 | 159 |
| `@view-transition` (cross-document), `pagereveal` | 126 (`pagereveal` 123) | 18.2 | 162 (8 Dec 2026) |
| `document.startViewTransition` | 111 | 18 | 144 |

Current releases: Chrome 159, Safari 27.3, Firefox 162. Everything is now cross-browser, but many installed Firefox and older iOS users lag, so treat both as progressive enhancement.

```css
@view-transition { navigation: auto; }          /* both pages, same origin */
.poster-rain { view-transition-name: rain; }    /* unique per page */
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }

@supports (animation-timeline: view()) {
  .reveal { animation: rise linear both; animation-timeline: view(); animation-range: entry 10% cover 35%; }
}
@keyframes rise { from { opacity: 0; translate: 0 4rem; } }
```
Set `animation-timeline` after the `animation` shorthand, which resets it. For canvas-driven choreography keep GSAP ScrollTrigger (+ Lenis); native timelines do not drive WebGL.

---

## 8. Headless Blender via `bpy`

[PyPI](https://pypi.org/project/bpy/) [src]: 5.3.1, **GPL-3.0**, `requires_python ==3.13.*`, macOS arm64 wheel about 255 MB, macOS 13+ (5.2.x wheels allow 11+). Blender's position: **published scripts that use the `bpy` API must be released under a GPL-compatible licence**, so license the shipped Blender scripts accordingly (keep them in their own folder with a GPL-3.0-or-later notice). Rendered images, exported models and .blend files are yours to license freely ([Blender licence manual](https://docs.blender.org/manual/en/latest/getting_started/about/license.html); summary from search, blender.org/about/license refused the fetch). Wheel not downloaded here; everything below is [untested].

```sh
uv venv --python 3.13 .venv-bpy && uv pip install --python .venv-bpy bpy==5.3.1
```
```python
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()                      # needed in background mode
for d in prefs.devices: d.use = (d.type == 'METAL')
print([(d.name, d.type, d.use) for d in prefs.devices])
sc.cycles.device = 'GPU'
sc.cycles.samples = 128
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.render.film_transparent = True
sc.render.image_settings.color_mode = 'RGBA'

# export (pick one compression)
bpy.ops.export_scene.gltf(filepath='model.glb', export_format='GLB',
    export_draco_mesh_compression_enable=False,
    export_meshopt_compression_enable=False)
```
Known issues: in background mode setting METAL without `get_devices()` silently renders on CPU ([#114326](https://projects.blender.org/blender/blender/issues/114326)); first Metal render compiles kernels (slow once); `bpy.ops` that need a window or area fail; one `bpy` per process, no reload; `read_factory_settings` resets add-on preferences, so set devices after it. Meshopt export option: [API docs](https://docs.blender.org/api/current/bpy.ops.export_scene.html) (5.2+ per third-party posts). Draco availability inside the wheel is unconfirmed.

Safer pipeline: export uncompressed, then
```sh
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
```
and `loader.setMeshoptDecoder(MeshoptDecoder)` from `three/addons/libs/meshopt_decoder.module.js`.

---

## 9. Playwright with installed Chrome and real GPU

`channel: 'chrome'` uses Chrome's new headless mode [src: [Playwright #33566](https://github.com/microsoft/playwright/issues/33566)]. Chromium's headless GPU [doc](https://chromium.googlesource.com/chromium/src.git/+/main/docs/gpu/using-gpu-hardware-in-headless-chrome.md) gives `--enable-gpu` (stops forced software rendering); its `--use-angle=vulkan` is Linux only. ARM Mac thread: [`--enable-gpu` from m112](https://groups.google.com/a/chromium.org/g/chromium-dev/c/8eR2GctzGuw).

**Not verified on this machine:** `--use-angle=metal` on macOS. Note that Playwright launches its own temporary profile, not a personal profile; confirm that is acceptable under the browser rule before running it. Probe:
```js
import { chromium } from 'playwright-core';
for (const args of [['--enable-gpu'], ['--enable-gpu', '--use-angle=metal']]) {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args });
  const p = await b.newPage();
  console.log(args, await p.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'no webgl2';
    const d = gl.getExtension('WEBGL_debug_renderer_info');
    return [gl.getParameter(d.UNMASKED_RENDERER_WEBGL), !!gl.getExtension('EXT_color_buffer_float')];
  }));
  await b.close();
}
```
Pass: renderer mentions `Apple M2` / Metal. Fail: `SwiftShader`. Do not take performance numbers from headless runs.
