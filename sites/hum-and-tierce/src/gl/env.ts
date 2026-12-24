import * as THREE from 'three';

/** A foundry yard for the bronze to reflect: mostly dark, two tall windows, a pale floor, verdigris all round. */
export function makeEnvironment(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(), disposables: { dispose(): void }[] = [];
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => { disposables.push(geo, mat); const m = new THREE.Mesh(geo, mat); scene.add(m); return m; };
  // Room: a vertical gradient, darker towards the top, so the metal has a horizon.
  add(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){
      vec3 low = vec3(.20,.29,.25), mid = vec3(.030,.052,.046), top = vec3(.012,.022,.02);
      float y = d.y;
      vec3 c = mix(mid, low, smoothstep(-.06,-.75,y)); c = mix(c, top, smoothstep(.1,.8,y));
      c += vec3(.12,.19,.165) * smoothstep(.25,-.9,d.z);        // the green wall behind
      gl_FragColor = vec4(c,1.); }`,
  }));
  const panel = (az: number, w: number, y0: number, y1: number, i: number, tint: THREE.ColorRepresentation) => {
    const m = add(new THREE.PlaneGeometry(1, 1, 1, 1), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(tint).multiplyScalar(i) } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ float e = smoothstep(0.,.32,u.x)*smoothstep(1.,.68,u.x)*smoothstep(0.,.18,u.y)*smoothstep(1.,.8,u.y); gl_FragColor = vec4(c, e); }',
    }));
    const a = (az * Math.PI) / 180, R = 12;
    m.position.set(Math.sin(a) * R, (y0 + y1) / 2, Math.cos(a) * R); m.scale.set(w, y1 - y0, 1); m.lookAt(0, (y0 + y1) / 2, 0);
  };
  // Azimuth 0 is behind the viewer. A surface turned by a reflects the room at 2a.
  panel(37, 1.9, -5, 15, 7.5, '#fff3e0');
  panel(141, 3.0, -9, 13, 4.2, '#cfeadd');
  panel(-31, 2.0, -5, 14, 5.5, '#fff8ec');
  panel(-128, 3.4, -8, 13, 3.4, '#d5efe2');
  // One hard-edged thing to see in the polish: the louvred opening of a bell chamber, two lights and a mullion.
  const louvre = (az: number) => {
    const m = add(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 u; void main(){
        float x = abs(u.x - .5) * 2.; float light = smoothstep(.13,.16,x) * smoothstep(.97,.94,x);
        float cx = (x - .55) / .42, arch = u.y - .80 - .19 * sqrt(max(0., 1. - cx * cx)); light *= 1. - smoothstep(-.004,.004,arch); light *= smoothstep(.02,.03,u.y);
        float s = fract(u.y * 15.); float slat = smoothstep(.0,.08,s) * smoothstep(.60,.50,s);
        gl_FragColor = vec4(mix(vec3(.6,.8,.72), vec3(24.,25.,22.), slat), light); }`,
    }));
    const a = (az * Math.PI) / 180, D = 11; m.position.set(Math.sin(a) * D, 2.2, Math.cos(a) * D); m.scale.set(3.9, 13, 1); m.lookAt(0, 2.2, 0);
  };
  louvre(68); louvre(-62);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(scene, 0.004, 0.1, 60, { size: 512 });
  pm.dispose(); for (const d of disposables) d.dispose();
  return rt.texture;
}
