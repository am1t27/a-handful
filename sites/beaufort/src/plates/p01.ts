import { glyph, setLine, put, dotless, q, CAP } from '../type';
import { type Scene, clamp, wgOf, wdOf, inked } from '../scene';
import { smoke } from './smoke';

// Light air: smoke drifts, vanes do not. The letters stand dead still; the dots of the two i's
// have gone up in smoke.
export function p01(s: Scene) {
  const { c, W, H, tall } = s;
  const rows = tall ? ['Light', 'air'] : ['Light air'];
  const wg = wgOf(s.F) - 10, wd = wdOf(s.F) - 4;
  const lean = clamp((tall ? 1.3 : 1.12) + s.k * 0.35, 0.2, 1.45), sz = tall ? 11.5 * (W / 390) : Math.max(12, H * 0.0175);
  // back to front, so that the lower thread passes behind the upper word
  for (let ri = rows.length - 1; ri >= 0; ri--) {
    const l = setLine(rows[ri], wg, wd);
    const size = tall ? Math.min(((H - s.a0) * 0.33) / CAP, (W * 0.98) / setLine('Light', wg, wd).width) : Math.min(H * 0.75, (H - s.a0) / 0.965, (W - s.rail - (s.solo ? W * 0.02 : s.cap.x + s.cap.w * 0.4)) / l.width);
    const lh = size * CAP, x0 = tall ? (ri ? W - s.rail - l.width * size : W * 0.03) : s.solo ? W * 0.02 : Math.max(W * 0.09, s.cap.x + s.cap.w + sz * 3 - (l.x[1] + l.w[1] / 2) * size), base = tall ? H - (s.bar && W < 700 ? 84 : -2) - (1 - ri) * lh * 1.32 : H - size * 0.245; // the g keeps its tail
    const warp = (x: number, y: number) => { const v = Math.max(0, base - y) / lh, b = s.gust(x, y) * v * v * 0.16; q.x = x + b * lh; q.y = y + b * lh * 0.1; };
    c.beginPath();
    for (let i = 0; i < l.ch.length; i++) {
      const g = glyph(l.ch[i], wg, wd, 0.05);
      put(c, l.ch[i] === 'i' ? dotless(g) : g, x0 + l.x[i] * size, base, size, warp);
    }
    inked(s, 5);
    for (let i = 0; i < l.ch.length; i++) if (l.ch[i] === 'i') {
      warp(x0 + (l.x[i] + l.w[i] / 2) * size, base - size * 0.53);
      const x = q.x, y = q.y;
      c.beginPath();
      for (let j = tall ? 1 : 0; j < 3; j++) smoke(s, 'direction of wind shown by smoke drift', x + (j - 1) * sz * 0.5, y - j * sz * 0.3, sz * (1 + j * 0.12), 330, 74, lean - 0.16 + j * 0.13, H * (tall ? 0.05 : 0.2), tall ? 0.22 : 0.45, H * (0.05 + j * 0.008), ri * 4 + i * 2 + j, (j - 1) * (tall ? 0.1 : 0.15), 1e9, 0, 0, j === 1 ? 0 : sz * (tall ? 7 : 11)); // the outer two show once they are clear of the middle one
      c.fill();
    }
  }
}
