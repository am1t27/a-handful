// node tests/strike.test.mjs: a harder pull is always louder and brighter; no blow is quite another; shapes have their own upper partials.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildProfile, IDEAL } from '../src/profile.ts';
import { voiceOf } from '../src/acoustics.ts';
import { renderStrike, RATE } from '../src/bell-dsp.ts';
// The mixing rule and the pull curve, read from the page's own source so they cannot drift apart.
const audio = readFileSync(new URL('../src/audio.ts', import.meta.url), 'utf8'), clap = readFileSync(new URL('../src/clapper.ts', import.meta.url), 'utf8');
const LAYERS = JSON.parse(/LAYERS = (\[[^\]]+\])/.exec(audio)[1]), [, a, b, c] = /strength = .*?=> ([\d.]+) \+ ([\d.]+) \* Math\.pow\(clamp\(pull\), ([\d.]+)\)/.exec(clap).map(Number);
const v = voiceOf(buildProfile(IDEAL)), bufs = LAYERS.map((velocity) => renderStrike(v, { velocity, seconds: 0.6 })[0]);
const mix = (q) => { const at = (k) => (q / LAYERS[k]) ** 1.25; if (q <= LAYERS[0]) return bufs[0].map((x) => x * at(0)); let k = 0; while (k < LAYERS.length - 2 && q > LAYERS[k + 1]) k++; const t = (q - LAYERS[k]) / (LAYERS[k + 1] - LAYERS[k]); return bufs[k].map((x, i) => x * (1 - t) * at(k) + bufs[k + 1][i] * t * at(k + 1)); };
let lastE = 0, lastB = 0; const rows = [];
for (const pull of [0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
  const q = a + b * pull ** c, x = mix(q); let e = 0, d = 0; for (let i = 1; i < x.length; i++) { e += x[i] ** 2; d += (x[i] - x[i - 1]) ** 2; }
  const db = 10 * Math.log10(e / x.length), hz = (Math.sqrt(d / e) * RATE) / (2 * Math.PI);
  assert(db > lastE || !lastE, `level at pull ${pull}`); assert(hz >= lastB - 0.5, `brightness at pull ${pull}: ${hz} after ${lastB}`); lastE = db; lastB = hz; rows.push(`${pull}: ${db.toFixed(1)} dB ${hz.toFixed(0)} Hz`);
}
console.log('pull rises all the way |', rows.join(' | '));
const [x] = renderStrike(v, { velocity: 0.7, take: 0, seconds: 1 }), [y] = renderStrike(v, { velocity: 0.7, take: 1, seconds: 1 }); let s = 0, n = 0; for (let i = 0; i < x.length; i++) { s += (x[i] - y[i]) ** 2; n += x[i] ** 2; } assert(s / n > 0.02); console.log(`two blows differ by ${(10 * Math.log10(s / n)).toFixed(1)} dB of the signal`);
const plate = (q) => voiceOf(buildProfile({ ...IDEAL, ...q })).plate; console.log('spread of the upper partials: true', plate({}).toFixed(2), 'gong', plate({ height: 0.36, waist: 0.88, flare: 0.1 }).toFixed(2), 'steeple', plate({ height: 1.42, waist: 0.5, flare: 0.9 }).toFixed(2), 'cow bell', plate({ height: 1.05, waist: 0.86, flare: 0 }).toFixed(2));
