// node sites/hum-and-tierce/tests/profile.test.mjs
import assert from 'node:assert/strict';
import { buildProfile, LIMITS, PARAM_KEYS, IDEAL, weightOf, encodeBell, decodeBell } from '../src/profile.ts';
const cross = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < -1e-16 && o(c, d, a) * o(c, d, b) < -1e-16;
};
let bad = 0, wmin = 1e9, wmax = 0;
for (let n = 0; n < 10000; n++) {
  const p = {};
  for (const k of PARAM_KEYS) { const [lo, hi] = LIMITS[k]; p[k] = n < 64 ? ((n >> PARAM_KEYS.indexOf(k)) & 1 ? hi : lo) : lo - 0.1 + Math.random() * (hi - lo + 0.2); }
  const b = buildProfile(p);
  for (let i = 0; i < b.outer.length; i++) {
    const [ro, yo] = b.outer[i], [ri, yi] = b.inner[i];
    assert(Number.isFinite(ro + yo + ri + yi));
    if (i < b.outer.length - 1) assert(ri > 0 && ri < ro, `wall ${JSON.stringify(b.params)} ${i}`);
    if (i) assert(yo > b.outer[i - 1][1] && yi > b.inner[i - 1][1], 'height must rise');
  }
  assert(b.inner.at(-1)[1] < b.outer.at(-1)[1]);
  if (n % 20 === 0) for (let i = 1; i < b.outer.length; i++) for (let j = 1; j < b.inner.length; j++) if (cross(b.outer[i - 1], b.outer[i], b.inner[j - 1], b.inner[j])) bad++;
  const w = weightOf(b); assert(w > 0); wmin = Math.min(wmin, w); wmax = Math.max(wmax, w);
  const r = decodeBell(encodeBell(b.params)); for (const k of PARAM_KEYS) assert(Math.abs(r[k] - b.params[k]) < 0.00005, k);
}
assert.equal(bad, 0);
assert.equal(decodeBell('nonsense'), null);
console.log('profile ok, weights', wmin.toFixed(0), 'to', wmax.toFixed(0), 'kg; ideal', weightOf(buildProfile(IDEAL)).toFixed(0), 'kg');
// A real bell: 70.2 cm across, 56.6 cm high, 214 kg, fundamental 585.9 Hz (Perrin, Charnley and dePont, 1983).
import { strikeHz } from '../src/acoustics.ts';
const taylor = buildProfile({ ...IDEAL, lip: 0.702, height: 0.566 / 0.702 }), kg = weightOf(taylor), hz = strikeHz(taylor);
assert(Math.abs(kg - 214) / 214 < 0.05, `weight ${kg}`); assert(Math.abs(hz - 585.9) / 585.9 < 0.01, `pitch ${hz}`);
console.log(`Taylor bell: ${kg.toFixed(0)} kg against 214 measured, ${hz.toFixed(0)} Hz against 586 measured`);
