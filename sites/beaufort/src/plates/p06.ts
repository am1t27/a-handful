import { glyph, setLine, fitWidth, put, q, CAP } from '../type';
import { type Scene, wgOf, noise } from '../scene';

// Strong breeze: whistling heard in telegraph wires. The top wire has found its note and throws
// its word about; the others hum.
export function p06(s: Scene) {
  const { c, W, H, tall, t } = s;
  const words = tall ? ['whistling', 'heard in', 'telegraph', 'wires'] : s.solo && H < 480 ? ['whistling', 'wires'] : ['whistling', 'in telegraph', 'wires'];
  const n = words.length, pole = tall ? W * 0.07 : W * 0.085, pw = tall ? W * 0.045 : W * 0.022, arm = tall ? W * 0.3 : W * 0.15;
  const y0 = s.solo ? (H < 480 ? H * 0.52 : H * 0.38) : tall ? s.bar + (s.a1 - s.bar) * 0.21 : H * 0.215, gap = s.solo ? (H < 480 ? H * 0.34 : H * 0.25) : tall ? (s.a1 - s.bar) * 0.235 : Math.min(H * 0.222, (s.a1 - H * 0.29) / 2), wg = wgOf(s.F) + 150;
  const A = (tall ? H * 0.006 : H * 0.0125) * (0.95 + 0.8 * s.k), span = W * 1.16;
  const uOf = (x: number) => ((((x - pole) / span) % 1) + 1) % 1;
  const wire = (x: number, w: number) => { const u = uOf(x); return y0 + w * gap + 4 * u * (1 - u) * H * (tall ? 0.018 : 0.036); };
  const hum = (x: number, w: number) => Math.sin(uOf(x) * Math.PI * (3 + ((w * 2) % 5))) * A * [3.2, 1.1, 1.3, 1.2][w] * (1 + (w === n - 1 ? 0.7 : 2.2) * s.gust(x, y0 + w * gap));
  c.strokeStyle = s.ink; c.lineWidth = tall ? 1.1 : 1.6; c.lineJoin = 'round';
  // the blur of a string is its two extremes and what lies between
  c.beginPath();
  for (let w = 0; w < n; w++) for (let j = -3; j <= 3; j++) for (let x = s.solo ? pole : -10; x <= W + 14; x += 10) {
    const y = wire(x, w) + hum(x, w) * j * 0.36; x <= (s.solo ? pole : -10) ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
  c.beginPath();
  c.rect(pole - pw / 2, y0 - H * (tall ? 0.05 : 0.09), pw, H * 1.2);
  for (let w = 0; w < n; w++) {
    c.rect(pole - arm / 2, y0 + w * gap + pw * 0.3, arm, pw * 0.8);
    c.rect(pole + arm * 0.38, y0 + w * gap - pw * 0.35, pw * 0.4, pw); c.rect(pole - arm * 0.38 - pw * 0.4, y0 + w * gap - pw * 0.35, pw * 0.4, pw);
  }
  c.fill();
  for (let w = 0; w < n; w++) {
    const x0 = pole + arm * 0.62, size = (gap * (tall ? 0.66 : 0.7)) / CAP, lh = size * CAP;
    const [wd, k] = fitWidth(words[w], wg, (W - s.rail - x0 - size * CAP * 0.2) / size, 0.02), l = setLine(words[w], wg, wd, 0.02);
    c.beginPath();
    for (let i = 0; i < l.ch.length; i++) {
      if (l.ch[i] === ' ') continue;
      const x = x0 + l.x[i] * size * k, cx = x + (l.w[i] * size * k) / 2, ph = Math.sin(t * 21 + w * 2) * 0.9;
      const a = wire(cx - 10, w) + hum(cx - 10, w) * ph, b = wire(cx + 10, w) + hum(cx + 10, w) * ph, sl = (b - a) / 20;
      const by = (a + b) / 2 - (tall ? 1.5 : 3), lean = 0.14 + 0.05 * noise(t * 3, i + w * 20) + 0.05 * s.k + s.gust(cx, by) * 0.5;
      const warp = (px: number, py: number) => { const v = Math.max(0, by - py); q.x = px + v * lean * (0.4 + 0.6 * v / lh); q.y = py + (px - cx) * sl; };
      put(c, glyph(l.ch[i], wg, wd, 0.05), x, by, size, warp, k);
    }
    c.fill();
  }
}
