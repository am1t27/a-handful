// node tests/render-audio.mjs <outdir>: the page's own strike, plus the room, as WAV files, with measurements.
import { writeFileSync, mkdirSync } from 'node:fs';
import { buildProfile, IDEAL } from '../src/profile.ts';
import { partialsOf, noteOf, strikeHz, voiceOf } from '../src/acoustics.ts';
import { renderStrike, tower, wav, RATE } from '../src/bell-dsp.ts';
const out = process.argv[2] ?? 'tests/out'; mkdirSync(out, { recursive: true });
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (2 * Math.PI / len) * (inv ? 1 : -1), h = len >> 1;
    for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k);
      for (let i = k; i < n; i += len) { const x = re[i + h] * c - im[i + h] * s, y = re[i + h] * s + im[i + h] * c; re[i + h] = re[i] - x; im[i + h] = im[i] - y; re[i] += x; im[i] += y; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
const conv = (x, h) => { let n = 1; while (n < x.length + h.length) n <<= 1; const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); a.set(x); c.set(h); fft(a, b); fft(c, d); for (let i = 0; i < n; i++) { const r = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = r; } fft(a, b, true); return a; };
const ir = tower(); export const WET = 0.5;
const bells = { ideal: [{}, 0.8], soft: [{}, 0.25], hard: [{}, 1], tenor: [{ lip: 2.0 }, 0.8], gong: [{ lip: 0.7, height: 0.36, waist: 0.88, shoulder: 0.78, thickness: 0.044, flare: 0.1 }, 0.8], steeple: [{ lip: 0.86, height: 1.42, waist: 0.5, shoulder: 0.4, thickness: 0.08, flare: 0.9 }, 0.8], cow: [{ lip: 0.42, height: 1.05, waist: 0.86, shoulder: 0.72, thickness: 0.05, flare: 0 }, 0.8] };
for (const [name, [q, velocity]] of Object.entries(bells)) {
  const p = buildProfile({ ...IDEAL, ...q }), ps = partialsOf(p), t0 = performance.now();
  const [L, R] = renderStrike(voiceOf(p), { velocity, take: +(process.env.TAKE ?? 0) }), ms = performance.now() - t0;
  const wl = conv(L, ir[0]), wr = conv(R, ir[1]);
  const l = L.map((v, i) => v + WET * wl[i]), r = R.map((v, i) => v + WET * wr[i]);
  const w0 = Math.floor(RATE); let e = 0, at0 = 0, m = 0; for (let i = 0; i < w0; i++) { e += l[i] * l[i]; if (Math.abs(l[i]) > m) { m = Math.abs(l[i]); at0 = i; } }
  const crest = 20 * Math.log10(m / Math.sqrt(e / w0));
  let pk = 0; for (let i = 0; i < l.length; i++) pk = Math.max(pk, Math.abs(l[i]), Math.abs(r[i]));
  if (name !== 'soft') for (let i = 0; i < l.length; i++) { l[i] *= 0.89 / pk; r[i] *= 0.89 / pk; }
  writeFileSync(`${out}/${name}.wav`, Buffer.from(wav(l, r)));
  const n = noteOf(strikeHz(p));
  console.log(name.padEnd(8), `${n.name}${n.octave} ${n.cents}c`, `peak ${pk.toFixed(2)} at ${(at0 / RATE * 1000).toFixed(1)} ms, ${crest.toFixed(1)} dB over first second`, `${(L.length / RATE).toFixed(1)}s in ${ms.toFixed(0)}ms`, ps.map((x) => `${x.name} ${x.hz.toFixed(0)}(${x.cents.toFixed(0)}c)`).join(' '));
  if (name === 'ideal') {
    // Peak check and decay per partial, by Goertzel windows at 1 s and 3 s.
    for (const x of ps) { const at = (s) => { const N = 48000, o = s * RATE; let a = 0, b = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); a += L[o + i] * w * Math.cos(2 * Math.PI * x.hz * i / RATE); b += L[o + i] * w * Math.sin(2 * Math.PI * x.hz * i / RATE); } return 20 * Math.log10(Math.hypot(a, b) / N * 4); };
      console.log('   ', x.name.padEnd(8), 'level at 0 s', at(0).toFixed(1), 'dB, 1 s', at(1).toFixed(1), ', 4 s', at(4).toFixed(1), ', T60', (180 / (at(1) - at(4))).toFixed(1), 's'); }
  }
}
