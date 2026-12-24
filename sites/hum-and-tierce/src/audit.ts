// Loudest moments of the page through the real chain, offline. Called by tests/levels.mjs only.
import { chain, layersFor, LAYERS } from './audio.ts';
import { RATE, renderStrike, tower } from './bell-dsp.ts';
import { bell } from './store.ts';
import { scaled } from './chapters.ts';
import { GAP, METHOD, rowStart } from './ringing.ts';

async function peak(seconds: number, blows: { at: number; b: number; v: number; g: number }[]) {
  const c = new OfflineAudioContext(2, seconds * RATE, RATE), buf = ([l, r]: [Float32Array, Float32Array]) => { const b = c.createBuffer(2, l.length, RATE); b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(r as Float32Array<ArrayBuffer>, 1); return b; };
  const from = new GainNode(c), cache = new Map<string, AudioBuffer>(); chain(c, from, buf(tower())).connect(c.destination);
  for (const { at, b, v, g } of blows) {
    for (const { layer, gain } of layersFor(v)) {
      const key = `${b} ${layer}`; if (!cache.has(key)) cache.set(key, buf(renderStrike(scaled(b), { velocity: LAYERS[layer] })));
      const s = new AudioBufferSourceNode(c, { buffer: cache.get(key)! }); s.connect(new GainNode(c, { gain: g * gain })).connect(from); s.start(at);
    }
  }
  const out = await c.startRendering(); let p = 0, e = 0, d = 0, z = 0; const x0 = out.getChannelData(0);
  for (let i = 1; i < RATE / 2; i++) { d += (x0[i] - x0[i - 1]) ** 2; z += x0[i] ** 2; }
  for (const ch of [0, 1]) for (const x of out.getChannelData(ch)) { p = Math.max(p, Math.abs(x)); e += x * x; }
  return `peak ${p.toFixed(2)}, rms ${(10 * Math.log10(e / out.length / 2)).toFixed(1)} dB, brightness ${((Math.sqrt(d / z) * RATE) / (2 * Math.PI)).toFixed(0)} Hz`;
}
export async function audit() {
  void bell;
  const pulls = Object.fromEntries(await Promise.all([0.03, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 1].map(async (v) => [`strength ${v}`, await peak(2, [{ at: 0, b: 6, v, g: 1 }])])));
  return {
    ...pulls,
    'hard strike': await peak(4, [{ at: 0, b: 6, v: 1, g: 1 }]),
    'ordinary strike': await peak(4, [{ at: 0, b: 6, v: 0.62, g: 1 }]),
    'twelve fast strikes': await peak(5, Array.from({ length: 12 }, (_, i) => ({ at: i * 0.16, b: 6, v: 1, g: 1 }))),
    'ten seconds of Plain Bob': await peak(11, METHOD.slice(0, 6).flatMap((r, i) => r.map((b, k) => ({ at: rowStart(i) + k * GAP, b, v: 0.7, g: 0.55 })))),
  };
}
