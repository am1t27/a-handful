import { glyph, put, q, CAP } from '../type';
import { type Scene, clamp } from '../scene';
import { smoke, tip } from './smoke';

// Calm: smoke rises vertically. The word is almost as big as the plate and almost not there, and its
// l is smoke, as dense as a letter up to the height of the C and thinning to nothing above it.
const HAIR = 53, GAP = 0.074;
const ink = (ch: string, wd: number) => {
  const p = glyph(ch, HAIR, wd, 0.1).xy; let lo = 9, hi = -9;
  for (let i = 0; i < p.length; i += 2) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
  return [lo, hi - lo];
};
export function p00(s: Scene) {
  const { c, W, H, tall, solo } = s;
  const phone = tall && s.bar > 0;
  const base = tall ? (s.a1 < H ? s.a1 - H * 0.03 : H * 0.55) : H - Math.max(24, H * 0.06), top = tall ? s.bar + (base - s.bar) * 0.2 : H * (solo ? 0.27 : 0.2);
  // it stops short of the wind barbs, and starts clear of the words
  const x0 = tall ? W * 0.045 : solo ? 6 : s.cap.x + s.cap.w + W * 0.03, x1 = W - (tall ? (phone ? 52 : W * 0.06) : 60 + 30);
  const lh = base - top, line = Math.max(1.7, Math.min(2.9, H * 0.0029)), sz = tall ? 9.6 * (W / 390) : Math.max(9.5, H * 0.0155), stem = sz * 2.1;
  // letters stand close together; they get wider, or their stems longer, to fill the space
  let size = lh / CAP;
  const width = (wd: number) => (ink('C', wd)[1] + ink('a', wd)[1] + ink('m', wd)[1] + GAP * 3) * size + stem;
  let lo = 50, hi = 200;
  for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (width(m) < x1 - x0) lo = m; else hi = m; }
  const wd = Math.round(lo); let grow = 0;
  if (width(50) > x1 - x0) { size *= (x1 - x0 - stem) / (width(50) - stem); grow = lh - size * CAP; }
  const cut = base - size * 0.08; // the straight part of every stem, where it can be drawn out
  const w = clamp(s.F / 0.3065, 0, 1.6), bend = 0.085 * w; // the first pixel of scroll already leans on it
  const warp = (x: number, y: number) => {
    if (grow) y -= grow * clamp((cut - y) / (size * 0.14));
    const v = Math.max(0, (base - y) / lh), b = (bend + s.gust(x, y) * 0.2) * v * v;
    q.x = x + b * lh; q.y = y + b * lh * 0.12;
  };
  let x = x0, lx = 0;
  c.beginPath();
  for (const ch of ['C', 'a', 'l', 'm']) {
    if (ch === 'l') { lx = x + stem / 2; x += stem + GAP * size; continue; }
    const [at, wide] = ink(ch, wd);
    put(c, glyph(ch, HAIR, wd, 0.03), x - at * size, base, size, warp);
    x += (wide + GAP) * size;
  }
  // filled and outlined, so that the hairline is the same all the way round
  c.lineWidth = line; c.lineJoin = 'round'; c.fill(); c.stroke();
  c.beginPath();
  // two threads make the stem, and a third carries on out of it
  const lean = 0.62 * w, soon = H * 0.75, up = Math.max(sz * 4, top - (tall ? s.bar : 64));
  tip.x = -1; // stays so if the stem is blown off the page before it reaches its height
  for (const j of [-1, 1]) smoke(s, 'smoke rises vertically', lx + j * sz * 0.52, base, sz, 520, 82, lean, soon, 0.01 + 0.1 * w, H * 0.034, 5, 0, lh);
  if (tip.x >= 0) smoke(s, 'smoke rises vertically', tip.x - sz * 0.52 * Math.cos(tip.th), tip.y - sz * 0.52 * Math.sin(tip.th), sz * 0.94, 400, 78, lean * 0.6, soon * 0.5, 0.02 + 0.12 * w, H * 0.034, 5, 0, sz, up, tip.th);
  c.fill();
}
