// Rain on cloth, made from noise. Nothing is created until someone asks to hear it.
let ctx: AudioContext | null = null, master: GainNode, air: GainNode, drum: GainNode, gut: GainNode, spin: GainNode, lp: BiquadFilterNode; let on = false;
function build() {
  const c = (ctx = new AudioContext()), sr = c.sampleRate; master = new GainNode(c, { gain: 0 }); lp = new BiquadFilterNode(c, { type: 'lowpass', frequency: 6000, Q: .3 }); lp.connect(master); const comp = new DynamicsCompressorNode(c, { threshold: -16, ratio: 3 }); master.connect(comp).connect(c.destination);
  const loop = (sec: number, fill: (l: Float32Array, r: Float32Array, n: number) => void) => { const n = Math.floor(sr * sec), b = c.createBuffer(2, n, sr); fill(b.getChannelData(0), b.getChannelData(1), n); const s = new AudioBufferSourceNode(c, { buffer: b, loop: true }); s.start(); return s; };
  const pink = (d: Float32Array) => { let a = 0, b = 0, e = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .997 * a + w * .03; b = .96 * b + w * .1; e = .6 * e + w * .3; d[i] = (a + b + e) * .5; } const f = 4000; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } };
  const noise = loop(5, (l, r) => { pink(l); pink(r); });
  // drops on proofed cloth: short, low, slightly tuned, never regular
  const taps = loop(7, (l, r, n) => { const N = 1500; for (let k = 0; k < N; k++) { const at = Math.floor(Math.random() * n), f = 260 + Math.random() ** 2 * 1500, len = Math.floor(sr * (.006 + Math.random() * .026)), a = Math.random() ** 3 * .55 + .03, p = Math.random(); for (let i = 0; i < len * 4; i++) { const e = Math.exp(-i / len) * a, s = Math.sin((i / sr) * 6.283 * f * (1 - i / (len * 14))) * .7 + (Math.random() * 2 - 1) * .3 * Math.exp(-i / (len * .3)), j = (at + i) % n; l[j] += s * e * (1 - p * .7); r[j] += s * e * (.3 + p * .7); } } });
  air = new GainNode(c, { gain: 0 }); drum = new GainNode(c, { gain: 0 }); gut = new GainNode(c, { gain: 0 }); spin = new GainNode(c, { gain: 0 });
  noise.connect(new BiquadFilterNode(c, { type: 'highpass', frequency: 700 })).connect(air).connect(lp); taps.connect(drum).connect(lp);
  const w = new BiquadFilterNode(c, { type: 'bandpass', frequency: 620, Q: 1.6 }), l1 = new OscillatorNode(c, { frequency: .37 }), l2 = new OscillatorNode(c, { frequency: 2.3 }); l1.connect(new GainNode(c, { gain: 180 })).connect(w.frequency); l2.connect(new GainNode(c, { gain: 90 })).connect(w.frequency); l1.start(); l2.start(); noise.connect(w).connect(gut).connect(master);
  noise.connect(new BiquadFilterNode(c, { type: 'bandpass', frequency: 1500, Q: .8 })).connect(spin).connect(master);
}
const to = (p: AudioParam, v: number, k = .12) => p.setTargetAtTime(v, ctx!.currentTime, k);
function hit(list: [number, number, number, OscillatorType][], noise = 0) { if (!ctx || !on) return; const t = ctx.currentTime; for (const [f, g, d, type] of list) { const o = new OscillatorNode(ctx, { frequency: f, type }), a = new GainNode(ctx, { gain: g }); a.gain.setTargetAtTime(0, t, d); o.connect(a).connect(master); o.start(t); o.stop(t + d * 8); } if (noise) { const n = Math.floor(ctx.sampleRate * .12), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * .12)); const s = new AudioBufferSourceNode(ctx, { buffer: b }); s.connect(new GainNode(ctx, { gain: noise })).connect(master); s.start(t); } }
export const rain = {
  toggle() { if (!ctx) build(); on = !on; void ctx!.resume(); to(master.gain, on ? .8 : 0, .25); return on; },
  set(r: number, porch: number, s: number, g: number) { if (!ctx || !on) return; to(air.gain, .30 * r * (1 - porch * .35)); to(drum.gain, .85 * r * (1 - porch * .8)); to(lp.frequency, porch > .5 ? 900 : 6500, .3); to(gut.gain, .5 * g * r); to(spin.gain, s * s * .5, .06); },
  click() { hit([[2100, .16, .008, 'square'], [3400, .1, .012, 'sine'], [540, .18, .02, 'sine']], .12); },
  snap() { hit([[95, .5, .05, 'sine'], [210, .2, .03, 'triangle']], .6); },
};
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : on && ctx.resume()); });
