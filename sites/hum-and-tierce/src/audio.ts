// Playback. The context is created inside the first gesture; until then, and when muted, everything is silent.
import { RATE, renderStrike, tower, wav, lengthScale, T60 } from './bell-dsp.ts';
import type { Partial5, Sounding } from './acoustics.ts';

export const WET = 0.5;
/** Strikes are rendered at four strengths and mixed between neighbours, so level and colour both rise all the way with the pull. */
export const LAYERS = [0.12, 0.4, 0.7, 1];
/** Two different landings of the clapper. Every blow is its own mixture of the two. */
export const TAKES = 2;
export function layersFor(velocity: number): { layer: number; gain: number }[] {
  const v = Math.max(0.02, Math.min(1, velocity)), at = (k: number) => Math.pow(v / LAYERS[k], 1.25);
  if (v <= LAYERS[0]) return [{ layer: 0, gain: at(0) }];
  let k = 0; while (k < LAYERS.length - 2 && v > LAYERS[k + 1]) k++;
  const t = (v - LAYERS[k]) / (LAYERS[k + 1] - LAYERS[k]);
  return [{ layer: k, gain: (1 - t) * at(k) }, { layer: k + 1, gain: t * at(k + 1) }].filter((x) => x.gain > 0.004);
}

let ctx: AudioContext | null = null, input: GainNode, master: GainNode;
let muted = false;
try { muted = localStorage.getItem('hum-tierce-muted') === '1'; } catch { /* private mode */ }
const muteFns = new Set<(m: boolean) => void>();
export const isMuted = () => muted;
export const onMute = (fn: (m: boolean) => void) => { muteFns.add(fn); fn(muted); };
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('hum-tierce-muted', m ? '1' : '0'); } catch { /* private mode */ }
  if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
  for (const fn of muteFns) fn(m);
}

type Pair = [Float32Array, Float32Array];
/** The room is worked out while the page is idle, before anyone touches anything. */
let room: Pair | null = null;
const roomNow = () => (room ??= tower(RATE));
(window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 400)))(() => { roomNow(); });

/** Dry and room into a gentle compressor. It adds make-up gain of its own, so the trim keeps the loudest peal under full scale. */
export const TRIM = 0.62;
export function chain(c: BaseAudioContext, from: AudioNode, ir: AudioBuffer): AudioNode {
  const lim = new DynamicsCompressorNode(c, { threshold: -9, knee: 9, ratio: 5, attack: 0.002, release: 0.22 }), trim = new GainNode(c, { gain: TRIM });
  const pre = new GainNode(c, { gain: 2.2 }); pre.connect(lim);
  from.connect(pre); from.connect(new ConvolverNode(c, { buffer: ir, disableNormalization: true })).connect(new GainNode(c, { gain: WET })).connect(pre);
  return lim.connect(trim);
}
/** Call from inside a user gesture. */
export function unlock(): AudioContext | null {
  if (!ctx) {
    try { ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: RATE }); } catch { try { ctx = new AudioContext(); } catch { return null; } }
    input = ctx.createGain(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
    const ir = ctx.sampleRate === RATE ? roomNow() : tower(ctx.sampleRate);
    const lim = chain(ctx, input, toBuffer(ir, ctx.sampleRate));
    lim.connect(master).connect(ctx.destination);
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}
export const audioTime = () => ctx?.currentTime ?? 0;
export const audioRunning = () => ctx?.state === 'running';

// ---- strikes, rendered at 48 kHz in a worker before they are needed ---------------------------------
const cache = new Map<string, { data: Pair | null; buffer?: AudioBuffer }>();
const keyOf = (b: Sounding, layer: number, take: number) => b.ps.map((p) => p.hz.toFixed(2)).join() + `|${b.plate.toFixed(3)}|${b.wall.toFixed(4)}|${layer}|${take}`;
let worker: Worker | null = null, jobId = 0;
/** Blows struck before their sound was worked out. They ring as soon as it is, a few hundredths later, and no frame waits. */
const waiting = new Set<() => void>();
const jobs = new Map<number, string>();
try {
  worker = new Worker(new URL('./dsp.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => { const c = cache.get(jobs.get(e.data.id)!); jobs.delete(e.data.id); if (c && !c.data) { c.data = [e.data.l, e.data.r]; c.buffer = toBuffer(c.data); } for (const f of [...waiting]) f(); };
  worker.onerror = () => { worker = null; };
} catch { worker = null; }
function toBuffer([l, r]: Pair, rate = RATE) {
  const b = new AudioBuffer({ numberOfChannels: 2, length: l.length, sampleRate: rate }); // needs no context, so it can be made before anyone has touched the page
  b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(r as Float32Array<ArrayBuffer>, 1); return b;
}
export function prepare(b: Sounding, layers = [2, 1, 3, 0], seconds?: number, takes = TAKES) {
  for (const take of Array(takes).keys()) for (const layer of layers) {
    const key = keyOf(b, layer, take); if (cache.has(key) || !worker) continue;
    cache.set(key, { data: null }); jobs.set(++jobId, key); worker.postMessage({ id: jobId, bell: b, velocity: LAYERS[layer], take, rate: RATE, seconds });
  }
  while (cache.size > 28) cache.delete(cache.keys().next().value!);
}
export interface Voice { stop(): void }
/** Strike now, or at an exact time on the audio clock. */
export function playStrike(b: Sounding, velocity: number, at?: number, pan = 0, gain = 1): Voice | null {
  if (!ctx) return null;
  const out = new GainNode(ctx, { gain }), p = new StereoPannerNode(ctx, { pan }), srcs: AudioBufferSourceNode[] = [], share = 0.15 + 0.7 * Math.random();
  out.connect(p).connect(input);
  const get = (layer: number, take: number, must: boolean) => {
    const key = keyOf(b, layer, take); let c = cache.get(key);
    if (!c?.data) { if (!must) return null; c ??= { data: null }; c.data = renderStrike(b, { velocity: LAYERS[layer], take, rate: RATE }); cache.set(key, c); }
    return (c.buffer ??= toBuffer(c.data!));
  };
  const start = (buffer: AudioBuffer, g: number) => { const s = new AudioBufferSourceNode(ctx!, { buffer }); s.connect(new GainNode(ctx!, { gain: g })).connect(out); s.start(at ?? 0); srcs.push(s); };
  let stopped = false;
  const go = (must: boolean) => {
    const parts = layersFor(velocity).map(({ layer, gain: g }) => ({ g, one: get(layer, 0, false), two: get(layer, 1, false), layer }));
    if (!must && !parts.every((q) => q.one || q.two)) return false;
    for (const { g, one, two, layer } of parts) { if (one && two) { start(one, g * share); start(two, g * (1 - share)); } else start(one ?? two ?? get(layer, 0, true)!, g); }
    srcs[0].onended = () => p.disconnect(); return true;
  };
  if (!go(!worker)) {
    prepare(b, layersFor(velocity).map((q) => q.layer), undefined, 1);
    const born = performance.now(), try1 = () => { if (stopped || performance.now() - born > 900) { waiting.delete(try1); return; } if (go(false)) waiting.delete(try1); }; waiting.add(try1);
  }
  return { stop() { stopped = true; const t = ctx!.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.12); for (const s of srcs) s.stop(t + 0.8); } };
}

// ---- one partial at a time, bowed ------------------------------------------------------------------
export interface Bow { pressure(v: number): void; release(): void }
export function bow(p: Partial5): Bow | null {
  const c = unlock(); if (!c) return null;
  const g = new GainNode(c, { gain: 0 }), t60 = T60[p.name] * lengthScale(p.idealHz) * 0.55;
  // Quiet partials low down need more level to be heard alone.
  const level = 0.17 * Math.pow(400 / p.hz, 0.35);
  const parts: [number, number, number][] = [[1, 0.6, -0.35], [1, 0.4, 0.35], [2.003, 0.05, 0], [3.01, 0.018, 0]];
  const oscs = parts.map(([r, a, pan], i) => {
    const o = new OscillatorNode(c, { frequency: p.hz * r + (i === 1 ? 0.7 : 0) });
    o.connect(new GainNode(c, { gain: a })).connect(new StereoPannerNode(c, { pan })).connect(g); o.start(); return o;
  });
  g.connect(input);
  return {
    pressure(v) { g.gain.setTargetAtTime(level * v, c.currentTime, 0.11); },
    release() {
      const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, t60 / 6.91);
      for (const o of oscs) o.stop(t + t60 * 1.2);
      oscs[0].onended = () => g.disconnect();
    },
  };
}

// ---- the bell as a file ---------------------------------------------------------------------------
export async function bellWav(b: Sounding): Promise<Blob> {
  const rate = 48000, one = renderStrike(b, { velocity: 0.8, rate, take: 0 }), two = renderStrike(b, { velocity: 0.8, rate, take: 1 + Math.floor(Math.random() * 1000) }), share = 0.3 + 0.4 * Math.random(), l = one[0].map((x, i) => x * share + two[0][i] * (1 - share)), r = one[1].map((x, i) => x * share + two[1][i] * (1 - share)), ir = tower(rate);
  const off = new OfflineAudioContext(2, l.length + Math.round(rate * 0.3), rate), buf = off.createBuffer(2, l.length, rate), irb = off.createBuffer(2, ir[0].length, rate);
  buf.copyToChannel(l as Float32Array<ArrayBuffer>, 0); buf.copyToChannel(r as Float32Array<ArrayBuffer>, 1);
  irb.copyToChannel(ir[0] as Float32Array<ArrayBuffer>, 0); irb.copyToChannel(ir[1] as Float32Array<ArrayBuffer>, 1);
  const src = new AudioBufferSourceNode(off, { buffer: buf });
  src.connect(off.destination);
  src.connect(new ConvolverNode(off, { buffer: irb, disableNormalization: true })).connect(new GainNode(off, { gain: WET })).connect(off.destination);
  src.start(0.012); // a breath of silence, so no player clips the attack
  const out = await off.startRendering(), L = out.getChannelData(0), R = out.getChannelData(1);
  // The file ends where the sound does, not in a second of dead silence.
  const tail = Math.round(rate * 0.2); for (let i = 0; i < tail; i++) { const k = i / tail; L[L.length - 1 - i] *= k * k; R[R.length - 1 - i] *= k * k; }
  let peak = 1e-6;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  for (let i = 0; i < L.length; i++) { L[i] *= 0.89 / peak; R[i] *= 0.89 / peak; }
  return new Blob([wav(L, R, rate)], { type: 'audio/wav' });
}
