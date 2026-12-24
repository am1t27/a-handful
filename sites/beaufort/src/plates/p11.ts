import { glyph, setLine, fitWidth, put, q, CAP } from '../type';
import { type Scene, rnd, clamp, noise, streak } from '../scene';

// Violent storm: wide-spread damage. Every line is torn right through, and the halves have slipped:
// far enough to hurt, never so far that the word is lost.
export function p11(s: Scene) {
  const { c, W, H, tall, t } = s;
  const LINES = tall || s.solo ? ['wide-', 'spread', 'damage'] : ['wide-spread', 'damage'];
  const go = clamp(0.8 + s.k * 0.7, 0.2, 1.15), n = LINES.length;
  // clear of the header above and the caption below
  const y0 = s.solo ? s.bar + 10 : tall ? s.bar + H * 0.02 : 78, y1 = (s.cap.h ? s.a1 : H) - H * 0.012;
  const wild = tall ? 0.5 : 1; // an upright line is narrow, and a full breath must leave it readable
  const slack = 0.3; // what the slipping, the gaps and the last descender need, in letter heights
  let lh = (y1 - y0) / (n * (1 + slack) + 0.1);
  if (tall) lh = Math.min(lh, W * 0.335); // or the letters are squeezed thinner than the font goes
  const size = lh / CAP, step = Math.min(lh * (1 + slack), (y1 - y0 - lh * 1.3) / (n - 1)), left = s.solo ? W * 0.01 : -W * 0.008;
  for (let r = n - 1; r >= 0; r--) {
    const base = y0 + lh * 1.06 + r * step, [wd, k] = fitWidth(LINES[r], 880, (W - s.rail - left - W * (s.rail ? 0.022 : 0)) / size), l = setLine(LINES[r], 880, wd);
    // the tear runs downhill on one line and uphill on the next, through the middle of the letters
    const at = base - lh * [0.4, 0.34, 0.44][r], tilt = [0.3, -0.24, 0.2][r] * lh;
    const tear = (x: number) => at + tilt * (x / W - 0.5) + noise(x / (W * 0.011), r + 40) * lh * 0.022 + noise(x / (W * 0.06), r + 60) * lh * 0.075;
    for (const low of [0, 1]) {
      const slip = go * W * [0.012, 0.03, 0.02][r] * (low ? -1 : 1) * (r % 2 ? -1 : 1), open = go * lh * (low ? 0.075 : -0.075), seed = r * 2 + low;
      const warp = (x: number, y: number) => {
        const u = clamp(x / W, 0, 1.25), g = s.gust(x, y), f = go * u * u, ph = u * 5 - t * (4.2 + rnd(seed) * 1.4) + seed * 1.7;
        q.x = x + slip * (1 + 1.6 * g * wild) + Math.cos(ph) * lh * 0.04 * f + streak(y, q.n, lh * 0.03, lh * 0.26 * go * (1 + 2.4 * g * wild), seed, t);
        q.y = y + open * (1 + 1.2 * g * wild) * (0.7 + 0.5 * u) + Math.sin(ph) * lh * 0.05 * f * (1 + 2 * g);
      };
      c.save(); c.beginPath(); q.n = 0;
      const K = 130, far = low ? base + lh * 0.7 : base - lh * 1.8;
      for (let j = 0; j <= K; j++) { const x = -W * 0.15 + (j / K) * W * 1.3; warp(x, tear(x)); j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
      warp(W * 1.15, far); c.lineTo(q.x + W, q.y); warp(-W * 0.15, far); c.lineTo(q.x - W, q.y);
      c.closePath(); c.clip();
      c.beginPath();
      for (let j = 0; j < l.ch.length; j++) put(c, glyph(l.ch[j], 880, wd, 0.03), left + l.x[j] * size * k, base, size, warp, k);
      c.fill(); c.restore();
    }
  }
}
