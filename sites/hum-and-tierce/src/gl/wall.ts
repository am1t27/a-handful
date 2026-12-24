import * as THREE from 'three';
import { NOISE, uNoise } from './noise.ts';

const VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
/** The wall behind the bell: old copper sheet, already the colour the bell will become.
 *  The sheet is painted once per size; only the soft shadow of the profile is live. */
export function makeWall() {
  const target = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter });
  const profile = new THREE.DataTexture(new Float32Array(64), 64, 1, THREE.RedFormat, THREE.FloatType);
  const u = {
    uRes: { value: new THREE.Vector2(1, 1) }, uAxis: { value: 0 }, uLip: { value: 0 }, uScale: { value: 1 }, uH: { value: 1 }, uShadow: { value: 1 },
    uGlow: { value: 0 }, uGlowY: { value: 0 }, uDim: { value: 0 }, uDpr: { value: 1 }, uSheet: { value: target.texture }, uProfile: { value: profile },
  };
  const quad = new THREE.PlaneGeometry(2, 2);
  const paint = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: { uRes: u.uRes, uNoise, uPx: { value: 1 } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: VERT,
    fragmentShader: `uniform vec2 uRes; uniform float uPx;
${NOISE}
void main(){
  vec2 p = vec2(gl_FragCoord.x / uPx, uRes.y - gl_FragCoord.y / uPx), q = p / 900.;
  float runs = fbm(vec3(q.x*13., q.y*1.1, 1.)), cloud = fbm(vec3(q*2.1, 4.)), fine = vnoise(vec3(q*vec2(210.,90.), 2.));
  vec3 a = vec3(.500,.665,.585), b = vec3(.600,.755,.675), c = vec3(.735,.850,.785);
  vec3 col = mix(a, b, smoothstep(.25,.75, cloud*.6 + runs*.4));
  col = mix(col, c, smoothstep(.55,.80, runs*.62 + cloud*.42) * .62); col *= .965 + .055*fine;
  float seam = abs(fract(p.y / (uRes.y*.52) + .22) - .5) * uRes.y*.52;
  col = mix(col, col*.80, (1.-smoothstep(.4,1.6,seam))*.55); col = mix(col, vec3(.84,.92,.87), (1.-smoothstep(.3,1.4,abs(seam-1.8)))*.28);
  gl_FragColor = vec4(col, 1.);
}` }));
  paint.frustumCulled = false;
  const paintScene = new THREE.Scene(); paintScene.add(paint); const cam = new THREE.Camera();
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: VERT,
    fragmentShader: `uniform vec2 uRes; uniform float uDim,uAxis,uLip,uScale,uH,uShadow,uGlow,uGlowY,uDpr; uniform sampler2D uSheet, uProfile;
void main(){
  vec2 s = gl_FragCoord.xy / uDpr, p = vec2(s.x, uRes.y - s.y); vec3 col = texture2D(uSheet, s / uRes).rgb;
  if (uShadow > .004) { // thrown right and down, softer further out
    vec2 o = vec2(.055,.05) * uScale * uH; float d = 0.;
    for (int i=0;i<3;i++){ float k = float(i)*.55+.6, y = (uLip - (p.y - o.y*k)) / uScale / uH, r = texture2D(uProfile, vec2(y,.5)).r * uScale, w = 26. + 46.*k;
      d += (1. - smoothstep(-w, w, abs(p.x - o.x*k - uAxis) - r)) * smoothstep(-.05*k, .05*k, y) * (1. - smoothstep(1.-.03*k,1.+.05*k,y)) / 3.; }
    col = mix(col, col*vec3(.30,.40,.385), d * .82 * uShadow); }
  col *= mix(vec3(1.), vec3(.60,.68,.68), uDim * (1. - smoothstep(uRes.x*.10, uRes.x*.42, abs(p.x - uAxis))));
  if (uGlow > .002) col = mix(col, vec3(.93,.60,.30), uGlow * .42 * exp(-pow(length(vec2(p.x-uAxis, p.y-uGlowY))/(uRes.y*.55), 1.6)));
  gl_FragColor = vec4(col, 1.);
}` });
  profile.minFilter = profile.magFilter = THREE.LinearFilter;
  const mesh = new THREE.Mesh(quad, mat); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return {
    mesh, u, profile,
    paint(r: THREE.WebGLRenderer, w: number, h: number, dpr: number) {
      u.uRes.value.set(w, h); target.setSize(Math.round(w * dpr), Math.round(h * dpr)); (paint.material as THREE.ShaderMaterial).uniforms.uPx.value = dpr;
      r.setScissorTest(false); r.setRenderTarget(target); r.render(paintScene, cam); r.setRenderTarget(null);
    },
  };
}
