// One paper shader for everything on the table. No library lighting: a single warm lamp with a real
// size, sky light gathered from several directions, colour bounced off the page, light through paper.

const bones = /* glsl */ `
uniform sampler2D bones;
mat4 boneAt(float i) {
  int k = int(i + 0.5), c = (k & 63) * 4, r = k >> 6;
  return mat4(texelFetch(bones, ivec2(c, r), 0), texelFetch(bones, ivec2(c + 1, r), 0), texelFetch(bones, ivec2(c + 2, r), 0), texelFetch(bones, ivec2(c + 3, r), 0));
}`;

// Moving frames borrow from the frame before. Every sheet's last position is known exactly (its last fold
// matrix), so each point looks up where it was, checks that the same surface was there, and blends.
const history = /* glsl */ `
uniform sampler2D hist; uniform mat4 prevVP; uniform vec4 past; // weight, size of the last frame in pixels, unused
in vec3 vQ;
vec4 remember(vec3 c, float keep) {
  float depth = 1.0 / gl_FragCoord.w;
  if (past.x <= 0.0) return vec4(c, depth);
  vec4 h = prevVP * vec4(vQ, 1.0); vec2 uv = h.xy / h.w * 0.5 + 0.5, px = uv * past.yz;
  if (min(uv.x, uv.y) < 0.001 || max(uv.x, uv.y) > 0.999) return vec4(c, depth);
  vec4 was = texture(hist, px / vec2(textureSize(hist, 0)));
  float same = 1.0 - smoothstep(0.004, 0.009, abs(was.a - h.w) / h.w), moved = length(uv - gl_FragCoord.xy / view) * past.z;
  return vec4(mix(c, was.rgb, past.x * keep * same * mix(1.0, 0.72, smoothstep(0.5, 6.0, moved))), depth);
}`;

export const paperVert = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
in vec3 position; in vec3 normal; in vec2 uv; in vec2 puv; in float bone; in vec4 tint; in float vellum;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix, prevModel; uniform sampler2D prevBones;
${bones}
out vec3 vQ;
invariant gl_Position;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vPuv; out vec4 vTint; out float vVellum;
void main() {
  mat4 m = modelMatrix * boneAt(bone);
  vec4 p = m * vec4(position, 1.0);
  int k = int(bone + 0.5), bc = (k & 63) * 4, br = k >> 6;
  vQ = (prevModel * (mat4(texelFetch(prevBones, ivec2(bc, br), 0), texelFetch(prevBones, ivec2(bc + 1, br), 0), texelFetch(prevBones, ivec2(bc + 2, br), 0), texelFetch(prevBones, ivec2(bc + 3, br), 0)) * vec4(position, 1.0))).xyz;
  vP = p.xyz; vN = mat3(m) * normal; vUv = uv; vPuv = puv; vTint = tint; vVellum = vellum;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

/** The panes of the Crystal Palace, taken out one by one from the top. glass runs 0 (all in) to 1 (all out). */
const panes = /* glsl */ `
uniform float glass;
bool paneGone(float y, vec2 at) {
  if (glass <= 0.0) return false;
  vec2 c = floor(at / vec2(0.018, 0.024)); float r = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
  return (1.0 - clamp((y - 0.13) / 0.5, 0.0, 1.0)) * 0.76 + r * 0.24 < glass * 1.001;
}`;

export const depthVert = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
in vec3 position; in vec2 puv; in float bone; in float vellum;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
${bones}
flat out float vVellum; out vec2 vPuv; out float vY;
invariant gl_Position;
void main() { vVellum = vellum; mat4 m = modelMatrix * boneAt(bone); vec4 p = m * vec4(position, 1.0); vPuv = puv; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`;

export const depthFrag = /* glsl */ `
precision highp float;
flat in float vVellum; in vec2 vPuv; in float vY; uniform float frame, solid; out vec4 o;
${panes}
void main() {
  if (vVellum > 0.5 && paneGone(vY, vPuv)) discard;
  if (vVellum > 0.5 && solid > 0.5) discard;
  // Vellum stops only part of the light: let some of the shadow map's texels through.
  if (vVellum > 0.5 && fract(52.9829189 * fract(dot(gl_FragCoord.xy + frame * 5.588, vec2(0.06711056, 0.00583715)))) > 0.3) discard;
  o = vec4(1.0);
}`;

const light = /* glsl */ `
uniform sampler2D lampMap, skyMap, grain;
uniform mat4 lampView; uniform vec4 lampLens; // tan of half angle, near, far, size of the lamp
uniform vec3 lampPos, lampColor, lampAim; uniform float lampSoft;
uniform mat4 skyMat[SKY]; uniform vec3 skyDir[SKY];
uniform vec3 fillColor, bounceColor; uniform float frame;

float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 disk(int i, int n, float a) { float r = sqrt((float(i) + 0.5) / float(n)), t = float(i) * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
float lampDepth(vec2 uv) { float d = texture(lampMap, uv).r; if (d > 0.99999) return 1e6; return lampLens.y * lampLens.z / (lampLens.z - d * (lampLens.z - lampLens.y)); }

// Contact hardening shadow. The receiver is treated as a plane, so a wide filter never shadows itself.
float lampShadow(vec3 P, vec3 N, float noise) {
  vec3 p = (lampView * vec4(P, 1.0)).xyz, n = mat3(lampView) * N;
  float t = -p.z; vec2 c = p.xy / t; float k = 0.5 / lampLens.x, pn = dot(n, p);
  if (max(abs(c.x), abs(c.y)) > lampLens.x * 0.98) return 1.0;
  float a = noise * 6.2831853, sum = 0.0, cnt = 0.0, bias = 0.004;
  float search = lampLens.w * lampSoft * 0.16 + 0.0012;
  for (int i = 0; i < BLOCK; i++) {
    vec2 q = c + disk(i, BLOCK, a) * search;
    float s = lampDepth(q * k + 0.5), nr = dot(n, vec3(q, -1.0)), e = min(pn / nr, t * 1.25);
    if (nr * pn > 0.0 && s < e - bias) { sum += s; cnt += 1.0; }
  }
  if (cnt < 0.5) return 1.0;
  float tb = sum / cnt;
  float r = max(lampLens.w * lampSoft * (1.0 / tb - 1.0 / t), 0.0009), lit = 0.0;
  for (int i = 0; i < TAPS; i++) {
    vec2 q = c + disk(i, TAPS, a + 1.7) * r;
    float s = lampDepth(q * k + 0.5), nr = dot(n, vec3(q, -1.0)), e = min(pn / nr, t * 1.25);
    lit += (nr * pn > 0.0 && s < e - bias) ? 0.0 : 1.0;
  }
  return lit / float(TAPS);
}

// Light from the room, blocked by whatever stands in the way.
vec2 skyLight(vec3 P, vec3 N, float noise) {
  float open = 0.0, side = 0.0;
  for (int k = 0; k < SKY; k++) {
    float w = dot(N, skyDir[k]);
    vec3 q = (skyMat[k] * vec4(P + N * 0.010 + skyDir[k] * 0.012, 1.0)).xyz;
    vec2 cell = vec2(float(k % 3), float(k / 3));
    float v = 0.0;
    for (int i = 0; i < SKYTAPS; i++) {
      vec2 u = q.xy + disk(i, SKYTAPS, noise * 6.28 + float(k)) * 0.011 * lampSoft;
      v += (max(abs(u.x - 0.5), abs(u.y - 0.5)) > 0.495) ? 1.0 : step(q.z - 0.0015, texture(skyMap, (u + cell) / vec2(3.0, SKYROWS)).r);
    }
    v /= float(SKYTAPS);
    open += v * max(w, 0.0); side += v;
  }
  return vec2(open * 2.0, side) / float(SKY);
}`;

export const paperFrag = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vPuv; in vec4 vTint; in float vVellum;
uniform vec2 view; uniform sampler2D ink; uniform float inked; uniform vec3 cameraPosition; uniform float through;
#ifdef PRESS
uniform sampler2D press; uniform float pressed;
#endif
${light}
${history}
${panes}
out vec4 o;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  if (vVellum > 0.5 && paneGone(vP.y, vPuv)) discard;
  vec3 G = normalize(vN); if (!gl_FrontFacing) G = -G;
  // Vellum is blended, so it has no history of its own: it keeps one steady pattern instead of a changing one.
  float noise = vVellum > 0.5 ? 0.37 : ign(gl_FragCoord.xy + frame * 5.588);
  vec3 col = vTint.a > 0.5 && inked > 0.5 ? texture(ink, vUv).rgb : lin(vTint.rgb);
  // Fibre: a little tooth in the surface, a little unevenness in the pulp.
  vec4 g = texture(grain, vPuv * 4.6), g2 = texture(grain, vPuv.yx * 1.37 + 0.3);
  vec3 T = normalize(abs(G.y) > 0.8 ? cross(G, vec3(0, 0, 1)) : cross(G, vec3(0, 1, 0))), B = cross(G, T);
  vec2 slope = (g.xy - 0.5) * 0.26 + (g2.xy - 0.5) * 0.07;
  float well = 0.0;
#ifdef PRESS
  if (vTint.a > 0.5) {
    vec2 e = 1.2 / vec2(textureSize(press, 0));
    float h = texture(press, vUv).r;
    vec2 d = vec2(texture(press, vUv + vec2(e.x, 0)).r - texture(press, vUv - vec2(e.x, 0)).r, texture(press, vUv + vec2(0, e.y)).r - texture(press, vUv - vec2(0, e.y)).r);
    G = normalize(G + pressed * 2.6 * vec3(d.x, 0.0, d.y));
    well = h * pressed;
  }
#endif
  vec3 N = normalize(G + T * slope.x + B * slope.y);
  col *= 0.965 + 0.05 * g.b + 0.045 * (g2.b - 0.5) * 2.0;
  col *= 1.0 - 0.05 * well;

  vec3 L = lampPos - vP; float d2 = dot(L, L); L /= sqrt(d2);
  float pool = smoothstep(0.70, 0.99, dot(-L, lampAim)) * 0.32 + 0.68;
  vec3 E = lampColor * pool * mix(1.0, dot(lampPos, lampPos) / d2, 0.36);
  float nl = dot(N, L), gl = dot(G, L);
  vec2 sky = skyLight(vP, G, noise);
  vec3 fill = fillColor * (sky.x * 0.86 + 0.14);
  vec3 bounce = bounceColor * (0.5 - 0.5 * G.y) * (0.25 + 0.75 * sky.y);
  float lit = 0.0, back = 0.0;
  if (gl > 0.0) lit = lampShadow(vP + G * 0.0035, G, noise) * max(nl, 0.0);
  float see = mix(through, 1.5, vVellum);
  if (gl < 0.0 && see > 0.0) back = lampShadow(vP - G * 0.012, -G, noise) * -gl;
  vec3 c = col * (E * lit + fill + bounce);
  c += mix(col * col, col, vVellum) * E * back * see * mix(vec3(1.0, 0.86, 0.72), vec3(1.0, 0.95, 0.86), vVellum);
  if (vVellum > 0.5) { c += col * E * lit * -0.35 + col * fill * 0.35 + col * col * E * 0.3; /* lamp light scattered inside the sheet */ float f = 1.0 - abs(dot(G, normalize(cameraPosition - vP))); o = vec4(c, mix(0.5, 0.86, f * f)); }
  else o = remember(c, 1.0);
}`;

export const tableVert = /* glsl */ `
precision highp float;
in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec3 vP; out vec3 vQ;
void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = vQ = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;

export const tableFrag = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
in vec3 vP; uniform vec3 tableA, tableB; uniform float wipe, prevWipe; uniform vec2 view; uniform vec4 calm;
${light}
${history}
out vec4 o;
void main() {
  vec3 G = vec3(0, 1, 0);
  float noise = ign(gl_FragCoord.xy + frame * 5.588);
  vec4 g = texture(grain, vP.xz * 1.1), g2 = texture(grain, vP.zx * 0.17);
  float side = smoothstep(-0.0015, 0.0015, vP.x - wipe);
  vec3 col = mix(tableA, tableB, side);
  col *= 0.975 + 0.05 * (g.b - 0.5) + 0.05 * (g2.b - 0.5);
  vec3 L = lampPos - vP; float d2 = dot(L, L); L /= sqrt(d2);
  float pool = smoothstep(0.70, 0.99, dot(-L, lampAim)) * 0.12 + 0.88;
  vec3 E = lampColor * pool * mix(1.0, dot(lampPos, lampPos) / d2, 0.1);
  vec3 N = normalize(G + vec3(g.x - 0.5, 0.0, g.y - 0.5) * 0.18);
  // The table is meant to read as one flat colour, so most of the falloff towards its far edge is held back.
  // Shadows fade out before they reach the words. calm: left column edges, then the band from the bottom up.
  vec2 at = gl_FragCoord.xy / view;
  float words = (1.0 - smoothstep(calm.x, calm.y, at.x)) * smoothstep(calm.z, calm.w, at.y);
  // Nothing to look up where the words are, or out on the table where no shadow reaches.
  bool plain = words > 0.995 || max(abs(vP.x) - 2.6, abs(vP.z) - 1.9) > 0.0;
  float lit = (plain ? 1.0 : mix(lampShadow(vP + G * 0.003, G, noise), 1.0, words)) * mix(max(dot(N, L), 0.0), -lampAim.y * dot(N, G), 0.7);
  // The new sheet of table has an edge, and the edge has a shadow.
  float under = 1.0 - 0.35 * (1.0 - side) * exp(-max(wipe - vP.x, 0.0) * 90.0) * step(abs(wipe), 30.0);
  vec2 sky = plain ? vec2(1.0) : skyLight(vP, G, noise); sky.x = mix(sky.x, 1.0, words);
  float swept = step(min(wipe, prevWipe) - 0.06, vP.x) * step(vP.x, max(wipe, prevWipe) + 0.02);
  o = remember(col * (E * lit * under + fillColor * (sky.x * 0.86 + 0.14)), 1.0 - swept);
}`;

export const veilFrag = /* glsl */ `
precision highp float; in vec2 vPuv; in float vY; out vec4 o;
${panes}
void main() { if (paneGone(vY, vPuv)) discard; o = vec4(1.0); }`;

export const quadVert = /* glsl */ `
precision highp float; in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const copyFrag = /* glsl */ `
precision highp float; uniform sampler2D src; out vec4 o;
void main() { o = texelFetch(src, ivec2(gl_FragCoord.xy), 0); }`;

export const addFrag = /* glsl */ `
precision highp float; in vec2 vUv; uniform sampler2D src; uniform float weight, part; out vec4 o;
void main() { o = vec4(texture(src, min(vUv * part, vec2(part) - 0.75 / vec2(textureSize(src, 0)))).rgb, weight); }`;

export const finishFrag = /* glsl */ `
precision highp float; in vec2 vUv; uniform sampler2D live, still; uniform float settle, frame, part; out vec4 o;
vec3 shoulder(vec3 x) { vec3 k = max(x - 0.72, 0.0); return min(x, vec3(0.72)) + 0.28 * (1.0 - exp(-k / 0.28)); }
void main() {
  // Moving frames are a little coarse, so their edges are eased with four half-pixel taps. Stills need none.
  vec2 px = 1.0 / vec2(textureSize(live, 0)), at = min(vUv * part, vec2(part) - 1.2 * px); vec3 now = vec3(0.0);
  for (int i = 0; i < 4; i++) now += 0.25 * texture(live, at + px * 0.42 * vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0)).rgb;
  vec3 c = mix(now, texture(still, vUv).rgb, settle);
  c = shoulder(c);
  c = mix(12.92 * c, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`;
