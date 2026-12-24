import { glyph, setLine, put, q } from '../type';
import { type Scene, wgOf, wdOf, noise, rnd, inked } from '../scene';

// Fresh breeze: small trees in leaf begin to sway. Four big heads on tall stems bend from the
// root, the way a fixed beam bends, and the last goes out of the frame. The small trees are small.
export function p05(s: Scene) {
  const { c, W, H, tall, t } = s;
  const base = H + 6, room = H - s.a0;
  const grow = (text: string, size: number, wg: number, wd: number, x0: number, track: number, trunk: number,
    topOf: (i: number, u: number) => number, swayOf: (i: number) => number, halo: number, seed0: number) => {
    const l = setLine(text, wg, wd, track);
    for (let i = 0; i < l.ch.length; i++) {
      if (l.ch[i] === ' ') continue;
      const seed = seed0 + i * 3, g = glyph(l.ch[i], wg, wd, 0.035), cx = x0 + (l.x[i] + l.w[i] / 2) * size, u = cx / W;
      const top = topOf(i, u), L = base - top;
      const sway = swayOf(i) + 0.08 * s.k + 0.045 * Math.sin(t * (1.5 + rnd(seed) * 0.5) - u * 5) + 0.025 * noise(t * 0.8 + seed, 3);
      const push = sway + s.gust(cx, top) * (tall ? 0.15 : 0.28);
      const warp = (x: number, y: number) => {
        // the stem bends; the head above it tips over in one piece
        const ys = Math.max(y, top), v = Math.max(0, (base - ys) / L), b = push * v * v * (1.5 - 0.5 * v), dx = b * L, ang = b * 1.35;
        const px = x - cx, py = y - ys, co = Math.cos(ang), si = Math.sin(ang);
        q.x = cx + dx + px * co - py * si; q.y = ys + 0.45 * b * dx + px * si + py * co;
      };
      c.beginPath();
      put(c, g, cx - (l.w[i] / 2) * size, top, size, warp);
      const w0 = size * trunk, w1 = w0 * 1.9, N = 26, y0 = top - size * ('mlrt'.includes(l.ch[i]) ? 0.12 : l.ch[i] === 'y' ? -0.12 : l.ch[i] === 'w' ? 0.33 : 0.03); // up into the fork of the w
      for (let j = 0; j <= N; j++) { const f = j / N; warp(cx + (w0 + (w1 - w0) * f * f), y0 + (base - y0) * f); j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
      for (let j = N; j >= 0; j--) { const f = j / N; warp(cx - (w0 + (w1 - w0) * f * f), y0 + (base - y0) * f); c.lineTo(q.x, q.y); }
      c.closePath();
      inked(s, halo);
    }
  };
  // four heads, each at its own height
  const wg = wgOf(s.F) + 250, wd = wdOf(s.F) + 6, tr = tall ? -0.13 : 0.03, big = setLine('sway', wg, wd, tr);
  const size = Math.min((W * (tall ? 0.93 : s.solo ? 0.8 : 0.98)) / big.width, room * (tall ? 0.72 : s.solo ? 0.62 : 0.74));
  const hs = tall ? [0.44, 0.74, 0.5, 0.78] : [0.42, 0.55, 0.47, 0.54];
  grow('sway', size, wg, wd, W * (tall ? -0.06 : s.solo ? 0.0 : -0.035), tr, 0.045, (i) => H - room * hs[i], (i) => (tall ? [0.1, 0.11, 0.09, 0.07] : [0.15, 0.2, 0.17, 0.3])[i], tall ? 5 : 9, 3);
  // the grove in front, close set so that it reads as two words
  const sw = wgOf(s.F) + 40, small = setLine('small trees', sw, 88, 0.02), ss = (W * (tall ? 0.8 : 0.52)) / small.width;
  grow('small trees', ss, sw, 88, tall ? W * 0.02 : W * 0.02, 0.02, 0.03, (i) => H - room * (tall ? 0.22 : 0.24) + (rnd(i + 4) - 0.5) * ss * 0.26, () => 0.17, 5, 70);
}
