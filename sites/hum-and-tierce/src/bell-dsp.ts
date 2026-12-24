// Modal synthesis of a struck bell as plain arithmetic: (partials, velocity, seed) to samples.
// Runs the same in node (tests), in the page (every strike) and for the WAV download.
import type { Partial5, Sounding } from './acoustics.ts';

export const RATE = 48000;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** T60 in seconds of the five tuned partials for a bell whose strike note is 330 Hz. */
export const T60: Record<Partial5['name'], number> = { hum: 21, prime: 9.5, tierce: 8, quint: 4.2, nominal: 4.4 };
const AMP: Record<Partial5['name'], number> = { hum: 0.24, prime: 0.3, tierce: 0.5, quint: 0.13, nominal: 0.95 };
/** Fraction of a hertz between the two halves of each doublet: a cast bell is never quite round. */
const SPLIT: Record<Partial5['name'], number> = { hum: 0.21, prime: 0.47, tierce: 0.83, quint: 1.3, nominal: 1.1 };

/** Partials above the nominal, as measured on a real bell: ratio to the strike note, level, T60. */
const UPPER: readonly (readonly [number, number, number])[] = [
  [2.514, 0.26, 3.6], [2.662, 0.2, 3.2], [3.011, 0.95, 4.2], [4.166, 0.95, 3.4], [5.433, 0.8, 2.8],
  [6.796, 0.66, 2.3], [8.215, 0.54, 1.9], [9.72, 0.44, 1.6], [11.3, 0.36, 1.35], [12.95, 0.29, 1.15], [14.7, 0.23, 0.95], [16.5, 0.18, 0.8],
  // Modes that ring for a moment and carry no pitch: the "tin" of the stroke.
  [3.46, 0.16, 0.6], [4.71, 0.16, 0.45], [5.02, 0.16, 0.36], [6.13, 0.17, 0.3], [7.37, 0.17, 0.24], [8.87, 0.17, 0.2], [10.41, 0.16, 0.16], [14.6, 0.14, 0.14], [17.2, 0.12, 0.1], [20.3, 0.1, 0.08],
];

/** Bigger bells ring longer. */
export const lengthScale = (strike: number) => Math.min(1.9, Math.max(0.32, Math.pow(330 / strike, 0.62)));

/** Partials of an even ring, m = 4 on, against which a church bell's thickened lip draws them together: f ~ m(m2-1)/sqrt(m2+1). */
const hoop = (m: number) => (m * (m * m - 1)) / Math.sqrt(m * m + 1);
/** Where an upper partial goes when the wall stops being a church bell's. */
function placeUpper(ratio: number, plate: number) {
  const m = 4 + (ratio - 2) * 0.86, even = (2 * hoop(m)) / hoop(4);
  return ratio * Math.pow(even / ratio, plate > 0 ? plate : plate * 0.8);
}

export interface StrikeOptions {
  velocity?: number; seconds?: number; rate?: number;
  /** The bell's own character: which weak modes it has, how its doublets split. The same for every blow. */
  seed?: number;
  /** One particular blow: no clapper lands twice in the same place. */
  take?: number;
}

/** Two channels, dry (no room). */
export function renderStrike(b: Sounding, opt: StrikeOptions = {}): [Float32Array, Float32Array] {
  const rate = opt.rate ?? RATE, vel = Math.min(1, Math.max(0.05, opt.velocity ?? 0.7)), ps = b.ps;
  const r = rng(opt.seed ?? 7), q = rng(1000 + (opt.take ?? 0) * 7919);
  const strike = ps[4].hz / 2, thin = Math.min(1.12, Math.max(0.26, Math.pow(b.wall / 0.081, 0.55)));
  const ls = lengthScale(strike) * thin, bright = 1 / Math.sqrt(thin);
  const seconds = opt.seconds ?? Math.min(16, Math.max(3.5, 9.5 * ls + 2));
  const n = Math.floor(seconds * rate), L = new Float32Array(n), R = new Float32Array(n);

  // The clapper is in contact for a fraction of a millisecond, less when it hits harder. The spectrum
  // of that push is what makes a hard strike bright, so level and colour come from one cause.
  const contact = (0.00046 - 0.00031 * vel) * Math.pow(330 / strike, 0.35);
  const push = (f: number) => {
    const x = 2 * f * contact, d = 1 - x * x;
    const v = Math.abs(d) < 1e-3 ? Math.PI / 4 : Math.abs(Math.cos((Math.PI * x) / 2) / d);
    return Math.max(v, 0.34 / (1 + 0.22 * x * x)); // real contact is not a perfect half sine: fill the zeros
  };
  const loud = Math.pow(vel, 1.25), BLOCK = 256;

  const ring = (f: number, amp: number, t60: number, pan: number, phase: number) => {
    if (f > rate * 0.45) return;
    const w = (2 * Math.PI * f) / rate, cw = Math.cos(w), sw = Math.sin(w);
    const k = Math.exp(-6.91 / (t60 * rate));
    // A quicker first fall and a long tail: energy leaves through the headstock before the air.
    const kf = Math.exp(-6.91 / (t60 * 0.16 * rate));
    // A mode needs a cycle or so to fill the metal and reach you, so low partials bloom behind the blow.
    const rise = Math.max(8, Math.floor((contact + 0.0007 + 0.95 / f) * rate));
    const gl = Math.cos(pan), gr = Math.sin(pan);
    let x = Math.sin(phase), y = Math.cos(phase), e1 = amp * 0.72, e2 = amp * 0.28;
    const end = Math.min(n, Math.ceil(t60 * 1.35 * rate));
    // The air between you and the bell is never still: each partial wanders a little, high ones more, each ear its own way.
    const drift = 0.03 + 0.09 * Math.min(1, f / 3500); let al = 1, ar = 1, dl = 0, dr = 0;
    for (let i = 0; i < end; i++) {
      if (i % BLOCK === 0) { const s = Math.min(1, i / rate / 0.25) * drift, tl = 1 + s * (q() * 2 - 1) * 2.6, tr = 1 + s * (q() * 2 - 1) * 2.6; dl = ((tl - al) * 0.09) / BLOCK; dr = ((tr - ar) * 0.09) / BLOCK; }
      al += dl; ar += dr;
      const a = (i < rise ? 0.5 - 0.5 * Math.cos((Math.PI * i) / rise) : 1) * (e1 + e2) * x;
      L[i] += a * gl * al; R[i] += a * gr * ar;
      const nx = x * cw + y * sw; y = y * cw - x * sw; x = nx;
      e1 *= k; e2 *= kf;
    }
  };
  const db = (range: number) => Math.pow(10, ((q() * 2 - 1) * range) / 20);
  const pair = (f: number, amp: number, t60: number, split: number, loose: number, phase: number) => {
    const c = Math.PI / 4, off = 0.16 + r() * 0.22, level = amp * db(loose);
    // How the blow is shared between the two halves depends on exactly where round the lip it lands.
    const lean = Math.min(0.78, Math.max(0.5, 0.56 + r() * 0.12 + (q() - 0.5) * 0.2)), slip = (q() - 0.5) * 0.7;
    ring(f - split / 2, level * lean, t60, c - off, phase + slip);
    ring(f + split / 2, level * (1 - lean), t60 * 0.93, c + off, phase + 0.5 - slip);
  };

  for (const p of ps) pair(p.hz, AMP[p.name] * push(p.hz), T60[p.name] * ls, SPLIT[p.name] * Math.pow(strike / 330, 0.5), 1.3, r() * 1.4);
  for (const [ratio, amp, t60] of UPPER) {
    const f = strike * placeUpper(ratio, b.plate) * (1 + (r() - 0.5) * 0.004);
    pair(f, amp * push(f) * (0.62 + 0.55 * vel) * bright, t60 * ls, 0.7 + r() * 2.2, 3, r() * Math.PI * 2);
  }
  // Every casting has dozens of weaker ring and shell modes between the named ones. No two bells share them.
  for (let k = 0; k < 34; k++) {
    const ratio = placeUpper(2.2 + 19 * Math.pow((k + r()) / 34, 1.25), b.plate), f = strike * ratio;
    pair(f, (0.03 + 0.12 * r() * r()) * push(f) * (0.4 + 0.8 * vel) * bright, (0.35 + 1.5 * r()) * Math.pow(6 / (ratio + 4), 0.7) * ls, 0.5 + r() * 4, 4.5, r() * Math.PI * 2);
  }

  // Iron on bronze: a few milliseconds of noise shaped by two resonances, and under it the weight of
  // the clapper itself, felt through the headstock as a short low push.
  let l1 = 0, b1 = 0, l2 = 0, b2 = 0;
  const f1 = 2 * Math.sin((Math.PI * Math.min(2600 * Math.pow(strike / 330, 0.3) * (0.92 + 0.16 * q()), 7000)) / rate);
  const f2 = 2 * Math.sin((Math.PI * 520) / rate), low0 = 78 + 46 * Math.min(2, strike / 392) * (0.94 + 0.12 * q());
  const m = Math.min(n, Math.floor(0.34 * rate)), onset = Math.max(8, 0.0011 * rate);
  for (let i = 0; i < m; i++) {
    const t = i / rate, w = (q() * 2 - 1) * Math.min(1, i / onset);
    const ex = w * Math.exp(-t / 0.006), low = w * Math.exp(-t / 0.014);
    l1 += f1 * b1; const h1 = ex - l1 - 0.7 * b1; b1 += f1 * h1;
    l2 += f2 * b2; const h2 = low - l2 - 0.5 * b2; b2 += f2 * h2;
    const up = t < 0.006 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.006) : 1;
    const thud = up * Math.sin(2 * Math.PI * low0 * t * (1 - 0.12 * t)) * Math.exp(-t / 0.052) * 0.62 * Math.min(1.1, thin);
    const s = b1 * 0.62 * (0.3 + 0.7 * vel) + b2 * 0.7 + thud;
    L[i] += s * 0.72; R[i] += s * 0.7;
  }

  // The clapper bounces: a second, much softer touch a few hundredths of a second later.
  const late = Math.floor((0.031 + 0.03 * q()) * rate), again = 0.07 + 0.08 * q();
  for (let i = n - 1; i >= late; i--) { L[i] += L[i - late] * again; R[i] += R[i - late] * again * 0.9; }

  const fade = Math.floor(0.25 * rate), g = 0.25 * loud;
  for (let i = 0; i < n; i++) {
    const f = i > n - fade ? (n - i) / fade : 1;
    L[i] *= g * f * f; R[i] *= g * f * f;
  }
  return [breathe(L, rate, q), breathe(R, rate, q)];
}

/** Moving air changes the length of the path to your ear by a few centimetres, about a tenth of a millisecond, a few
 *  times a second. It is why a held note outdoors is never quite still. Cubic interpolation keeps the top end. */
function breathe(x: Float32Array, rate: number, q: () => number) {
  const n = x.length, out = new Float32Array(n), step = Math.floor(rate / 3), g = () => (q() + q() + q() - 1.5) * 2 * 0.0001 * rate, base = 0.00045 * rate;
  let a = g(), b = g(), c = g(), d = g(), j = 0;
  for (let i = 0; i < n; i++, j++) {
    if (j === step) { j = 0; a = b; b = c; c = d; d = g(); }
    const t = j / step, w = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const at = i - Math.max(0, base + w * Math.min(1, i / step)), k = Math.floor(at), f = at - k; if (k < 1 || k + 2 >= n) continue;
    const p0 = x[k - 1], p1 = x[k], p2 = x[k + 1], p3 = x[k + 2];
    out[i] = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  }
  return out;
}

/** Impulse response of a stone ringing chamber: a few hard early returns, then a darkening tail. */
export function tower(rate = RATE, seconds = 2.6, seed = 11): [Float32Array, Float32Array] {
  const n = Math.floor(rate * seconds), r = rng(seed);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  for (const d of out) {
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const cut = 0.52 * Math.exp(-t * 1.5) + 0.05;
      a += (r() * 2 - 1 - a) * cut; b += (a - b) * Math.min(1, cut * 1.7);
      d[i] = b * Math.exp((-6.91 * t) / (seconds * 0.86)) * (1 - Math.exp(-t / 0.014)) / Math.sqrt(cut);
    }
    for (let k = 0; k < 9; k++) {
      const at = Math.floor((0.007 + r() * 0.055) * rate), g = (0.55 - at / rate * 6) * (r() < 0.5 ? -1 : 1);
      for (let j = 0; j < 14; j++) d[at + j] += g * Math.exp(-j / 4) * 0.8;
    }
    let e = 0;
    for (let i = 0; i < n; i++) e += d[i] * d[i];
    const s = 1 / Math.sqrt(e);
    for (let i = 0; i < n; i++) d[i] *= s;
  }
  return out;
}

/** 16 bit stereo WAV. */
export function wav(L: Float32Array, R: Float32Array, rate = RATE): ArrayBuffer {
  const n = L.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++, o += 4) {
    v.setInt16(o, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    v.setInt16(o + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return buf;
}
