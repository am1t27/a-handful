// What you see when the bell rings: five modes, each with its own slowed-down motion and decay.
// Real partials move thousands of times too fast and too little to see, so the page shows them
// at a few cycles a second and many times life size, in the right shapes and the right order of dying.
import { PARTIAL_NAMES, MODES } from './acoustics.ts';
import { clamp } from './store.ts';

const VIS_HZ = [1.9, 3.1, 3.9, 4.9, 6.3], VIS_T60 = [9, 5.2, 4.6, 3.2, 2.7], WEIGHT = [0.62, 0.5, 0.62, 0.34, 0.5];
export const M = PARTIAL_NAMES.map((n) => MODES[n].m);
export const NODE = PARTIAL_NAMES.map((n) => MODES[n].node);

export const ring = {
  amp: new Float32Array(5),
  phase: new Float32Array(5),
  /** amp * cos(phase): the displacement of each mode at an antinode of the lip, now. */
  now: new Float32Array(5),
  energy: 0,
  /** Which mode is shown alone, or -1. */
  solo: -1,
};
export function excite(velocity: number) {
  for (let k = 0; k < 5; k++) { ring.amp[k] = Math.min(1.15, ring.amp[k] * 0.4 + WEIGHT[k] * (0.3 + 0.8 * velocity) * (k > 2 ? 0.5 + 0.6 * velocity : 1)); ring.phase[k] = -Math.PI / 2; }
}
export function hold(k: number, v: number) { ring.amp[k] += (v - ring.amp[k]) * 0.12; }
export function stepRing(dt: number, still: boolean) {
  let e = 0;
  for (let k = 0; k < 5; k++) {
    ring.amp[k] *= Math.exp((-6.91 * dt) / VIS_T60[k]);
    if (ring.amp[k] < 0.0015) ring.amp[k] = 0;
    ring.phase[k] += dt * VIS_HZ[k] * Math.PI * 2;
    // Reduced motion: the bent shape is held and relaxes, it does not vibrate.
    ring.now[k] = ring.amp[k] * (still ? 0.8 : Math.cos(ring.phase[k]));
    e += ring.amp[k];
  }
  ring.energy = e;
}
/** Displacement along the height, v = 0 at the lip and 1 at the crown, still at `node`. The shader has the same line. */
export function shape(node: number, v: number) {
  const b = clamp(1 - v);
  return node ? (b * (1 - v / node)) / (1 + (0.9 * v) / node) : Math.pow(b, 1.35);
}
/** The clapper strikes at theta = 90 degrees, so every mode has an antinode there.
 *  Sum of all modes at an angle round the bell, as a fraction of the radius. */
export const GAIN = 0.068;
export function displacement(theta: number, v: number) {
  let d = 0;
  for (let k = 0; k < 5; k++) if (ring.now[k]) d += ring.now[k] * shape(NODE[k], v) * Math.cos(M[k] * (theta - Math.PI / 2));
  return d * GAIN;
}
