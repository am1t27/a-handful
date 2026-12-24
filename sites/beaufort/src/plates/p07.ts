import { glyph, setLine, fitWidth, put, q, CAP } from '../type';
import { type Scene, wgOf, noise, clamp } from '../scene';

// Near gale: inconvenience felt when walking against the wind. The paragraph leans into it and
// the wind pushes its measure in: the width axis takes the strain, line by line.
export function p07(s: Scene) {
  const { c, W, H, tall, t } = s;
  const text = tall ? ['inconve', 'nience', 'felt when', 'walking', 'against', 'the wind'] : ['inconvenience', 'felt when', 'walking', 'against', 'the wind'];
  const n = text.length, y0 = s.solo ? s.bar + 8 : tall ? s.bar + H * 0.008 : -H * 0.012, y1 = tall ? s.a1 - H * 0.02 : H * 1.0, lead = (y1 - y0) * 0.022;
  const lh = (y1 - y0 - lead * (n - 1)) / n, wg = wgOf(s.F) + 210;
  const push = (y: number) => {
    const v = (y - y0) / (y1 - y0), vc = s.solo ? 0.55 : tall ? 0.7 : clamp((s.cap.y + s.cap.h / 2 - y0) / (y1 - y0), 0.3, 0.7), g = s.gust(W * 0.25, y);
    const bow = Math.exp(-(((v - vc) / 0.33) ** 2));
    return W * ((tall ? 0.03 : 0.05) + (s.solo ? 0.3 : tall ? 0.36 : 0.47) * bow * (0.95 + 0.4 * s.k) * (1 + 0.55 * g)) + noise(v * 3.2 + t * 1.7, 4) * W * 0.012 * (1 + 3 * g);
  };
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const y = y0 + lh + i * (lh + lead), size = lh / CAP, left = push(y - lh / 2), right = W - s.rail;
    const base = right - left, [wd, k] = fitWidth(text[i], wg, base / size), l = setLine(text[i], wg, wd);
    const warp = (x: number, yy: number) => {
      const u = (x - left) / base, L = push(yy);
      // squeezed hardest at the windward side
      const m = u + 0.34 * u * (u - 1);
      q.x = L + m * (right - L);
      q.y = yy + (1 - u) * (1 - u) * noise(yy / lh * 0.9 + t * 2.1, 8) * lh * 0.03;
    };
    for (let j = 0; j < l.ch.length; j++) if (l.ch[j] !== ' ') put(c, glyph(l.ch[j], wg, wd, 0.05), left + l.x[j] * size * k, y, size, warp, k);
  }
  c.fill();
}
