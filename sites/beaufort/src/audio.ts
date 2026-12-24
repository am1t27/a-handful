import { breath } from './wind';
let ctx: AudioContext | null = null;
const context = () => { ctx ??= new AudioContext(); void ctx.resume(); return ctx; };

// --- microphone: breath is broadband and low, speech is not ---
let stream: MediaStream | null = null, an: AnalyserNode | null = null, td: Float32Array<ArrayBuffer>, fd: Uint8Array<ArrayBuffer>;
let floor = 0.02;
export const micOn = () => !!stream;
export async function startMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const c = context();
  an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.5;
  td = new Float32Array(an.fftSize); fd = new Uint8Array(an.frequencyBinCount); floor = 0.02;
  c.createMediaStreamSource(stream).connect(an); // goes no further than this meter
}
export function stopMic() { stream?.getTracks().forEach((t) => t.stop()); stream = null; an = null; breath.mic = 0; }
export function readMic() {
  if (!an) return;
  an.getFloatTimeDomainData(td); an.getByteFrequencyData(fd);
  let s = 0; for (let i = 0; i < td.length; i++) s += td[i] * td[i];
  const rms = Math.sqrt(s / td.length);
  // how full the low and middle bands are: breath fills them evenly, a voice leaves gaps
  let full = 0; for (let i = 1; i < 40; i++) if (fd[i] > 105) full++;
  floor += (Math.min(rms, 0.08) - floor) * (rms < floor ? 0.08 : 0.002);
  const v = Math.max(0, (rms - floor * 1.8 - 0.015) / 0.16) * (0.35 + 0.65 * Math.min(1, full / 26));
  breath.mic = v < 0.04 ? 0 : Math.min(1.25, Math.sqrt(v) * 1.1);
}

// --- wind ---
let out: GainNode | null = null, low: BiquadFilterNode, band: BiquadFilterNode, whistle: BiquadFilterNode, gl: GainNode, gb: GainNode, gw: GainNode;
let on = false;
export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  const c = context();
  if (!out) {
    const len = c.sampleRate * 4, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let p0 = 0, p1 = 0, p2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; p0 = 0.997 * p0 + w * 0.03; p1 = 0.96 * p1 + w * 0.12; p2 = 0.6 * p2 + w * 0.2; d[i] = (p0 + p1 + p2) * 0.7; }
    for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[len - 4000 + i] * (1 - f); }
    const src = c.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = (len - 4000) / c.sampleRate;
    const mk = (type: BiquadFilterType, Q: number) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.Q.value = Q; g.gain.value = 0; src.connect(f).connect(g); return [f, g] as const; };
    out = c.createGain(); out.gain.value = 0;
    [low, gl] = mk('lowpass', 0.4); [band, gb] = mk('bandpass', 1.1); [whistle, gw] = mk('bandpass', 22);
    gl.connect(out); gb.connect(out); gw.connect(out); out.connect(c.destination); src.start();
  }
  out.gain.setTargetAtTime(v ? 1 : 0, c.currentTime, 0.15);
}
/** F is the force on the page; `hush` goes to 1 in the eye. */
export function blowSound(F: number, t: number, hush: number) {
  if (!ctx || !out || !on) return;
  const n = ctx.currentTime, wob = 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 2);
  const f = Math.min(1.2, F / 12 + breath.level * 0.45 * (1 - hush)), v = (1 - hush) * (stream ? 0.35 : 1);
  low.frequency.setTargetAtTime(120 + 700 * f, n, 0.12); gl.gain.setTargetAtTime(v * Math.pow(f, 1.5) * 0.75, n, 0.12);
  band.frequency.setTargetAtTime(300 + 900 * f + 260 * wob * f, n, 0.2); gb.gain.setTargetAtTime(v * f * f * (0.35 + 0.4 * wob), n, 0.2);
  const w = Math.exp(-(((F - 6) / 1.1) ** 2)) + 0.25 * Math.max(0, f - 0.75);
  whistle.frequency.setTargetAtTime(880 + 240 * wob + 260 * breath.level, n, 0.25); gw.gain.setTargetAtTime(v * w * 0.9 * (0.4 + wob), n, 0.25);
}
