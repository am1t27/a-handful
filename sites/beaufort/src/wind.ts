// The visitor's breath. Everything else on the page is a function of scroll and time; this is the
// only thing with a memory, and it forgets completely within a couple of seconds.
const N = 256, RATE = 60;
const buf = new Float32Array(N);
let head = 0, acc = 0, level = 0;
export const breath = { hold: 0, mic: 0, puff: 0, y: 0.5, level: 0, still: false };
let py = 0.5;

export function step(dt: number) {
  const target = Math.max(breath.hold, breath.mic, breath.puff);
  if (breath.still) { level = target > (level ? 0.12 : 0.3) ? 0.8 : 0; buf.fill(level); breath.level = level; py = breath.y; return; }
  acc += Math.min(dt, 0.25);
  while (acc >= 1 / RATE) {
    acc -= 1 / RATE;
    level += (target - level) * (target > level ? 0.13 : 0.045);
    if (target === 0 && level < 0.002) level = 0;
    py += (breath.y - py) * 0.1;
    head = (head + 1) % N; buf[head] = level;
  }
  breath.level = level;
}
export const quiet = () => { if (level > 0) return false; for (let i = 0; i < 90; i++) if (buf[(head - i + N) % N] > 0) return false; return true; };
/** Gust at a point: it enters at the left edge and crosses the page in about half a second. */
export function gustAt(x: number, y: number, W: number, H: number) {
  const back = Math.min(N - 2, Math.max(0, (x / W) * 0.5 * RATE)), i = Math.floor(back), f = back - i;
  const v = buf[(head - i + N) % N] * (1 - f) + buf[(head - i - 1 + N) % N] * f;
  if (v <= 0) return 0;
  const r = (y / H - py) / 0.32;
  return v * (0.72 + 0.5 * Math.exp(-r * r));
}
export interface Snap { b: Float32Array; y: number }
export function snap(into: Snap) { for (let i = 0; i < N; i++) into.b[i] = buf[(head - i + N) % N]; into.y = py; }
export const newSnap = (): Snap => ({ b: new Float32Array(N), y: 0.5 });
export function gustOf(s: Snap, x: number, y: number, W: number, H: number) {
  const i = Math.min(N - 1, Math.max(0, Math.round((x / W) * 0.5 * RATE))), r = (y / H - s.y) / 0.32;
  return s.b[i] * (0.72 + 0.5 * Math.exp(-r * r));
}
