import { glyph, setLine, put, stamp, q, CAP } from '../type';
import { type Scene, wgOf, wdOf, rnd, noise, inked, free } from '../scene';

// Light breeze: leaves rustle. Letters hang from the top edge like foliage, each from its own
// stalk, and only their tips tremble.
export function p02(s: Scene) {
  const { c, W, H, tall, t } = s;
  const R = tall ? 5 : 4, lh = tall ? H * 0.105 : H * 0.2, size = lh / CAP;
  const wg = wgOf(s.F) + 110, wd = wdOf(s.F) + 6;
  const wide = setLine('leaves rustle ', wg, wd, 0.075), size0 = size;
  // an upright page is one word wide, so every row there is a whole word
  const rowsUp = ['rustle', 'leaves', 'rustle', 'leaves', 'rustle'];
  for (let r = R - 1; r >= 0; r--) {
    const l = tall ? setLine(rowsUp[r], wg, wd, 0.05) : wide, size = tall ? Math.min(lh / CAP, (W * 0.97) / l.width) : size0;
    const y = -lh * 0.42 + r * lh * 0.93, off = tall ? (W - l.width * size) / 2 : -((r * 0.37 + 0.12) % 1) * l.width * size;
    for (let k = 0; k < (tall ? 1 : 4); k++) for (let i = 0; i < l.ch.length; i++) {
      const x = off + (k * l.width + l.x[i]) * size, seed = r * 131 + k * 17 + i;
      if (l.ch[i] === ' ' || x > W + size || x < (s.solo ? 0 : -size)) continue;
      const u = x / W;
      // the bough thins out towards the lower left
      if (tall ? r > 2 && r + rnd(seed) * 0.8 > 3.2 + u * 1.4 : r + rnd(seed) * 1.2 > 1.7 + u * 2.7) continue;
      const cx = x + (l.w[i] * size) / 2, gu = s.gust(cx, y);
      const hang = (rnd(seed + 5) - 0.5) * 0.55 - 0.1, tip = 0.10 + 0.05 * s.k + gu * 0.5;
      const a = -hang - (Math.sin(t * (5 + rnd(seed) * 3) + seed) * 0.5 + noise(t * 2.2, seed)) * tip * 0.45 - tip * 0.5;
      const flut = Math.sin(t * 11 + seed * 2.1) * (0.018 + gu * 0.05) * size;
      const warp = (px: number, py: number) => {
        const v = Math.max(0, (py - y) / lh), b = a * (0.55 + 0.75 * v), co = Math.cos(b), si = Math.sin(b), dx = px - cx, dy = py - y;
        q.x = cx + dx * co - dy * si + flut * v * v * v; q.y = y + dx * si + dy * co;
      };
      c.beginPath();
      put(c, glyph(l.ch[i], wg, wd, 0.06), x, y + lh, size, warp);
      inked(s, size * 0.035);
    }
  }
  // a few that let go
  c.beginPath();
  const fall = 'leaf';
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.035 + i * 0.27 + s.k * 0.2 + 0.1) % 1, sw = Math.sin(u * 19 + i * 2);
    const x = W * (tall || s.solo ? 0.15 + i * 0.16 : 0.34 + i * 0.12) + sw * lh * 0.35 + u * W * 0.22, y = H * (0.42 + u * 0.66);
    if (free(s, x, y, size * 0.4)) stamp(c, glyph(fall[i], wg, wd, 0.1), x, y, size * 0.62, sw * 0.9 + i, 0.2, -0.3);
  }
  inked(s, size * 0.03);
}
