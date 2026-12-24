import { glyph, fitWidth, setLine, put, q, CAP } from '../type';
import { type Scene, clamp, wgOf, TAU, noise } from '../scene';

// Gentle breeze: wind extends light flag. A flag of solid ink with its words left as bare paper,
// hoisted on a staff that crosses the page. Each line is stretched by the width axis to fill it.
export function p03(s: Scene) {
  const { c, W, H, tall, t } = s;
  const lift = clamp(0.86 + s.k * 0.5, 0.35, 1.1);
  const sx = tall ? Math.min(W * 0.045, s.cap.x - 6) : s.solo ? W * 0.035 : W * 0.305, top = tall ? s.bar + (s.a1 - s.bar) * 0.09 : H * (s.solo ? 0.21 : 0.09);
  const fh = tall ? (s.a1 - top) * 0.9 : H * 0.7, fw = tall ? W * 1.22 : s.solo ? W * 1.3 : W * 0.94;
  const text = tall ? ['wind', 'extends', 'light', 'flag'] : ['wind', 'extends', 'light flag'];
  const n = text.length, pad = fh * 0.06, room = fh - pad * 2 - fh * 0.055; // room below for the descenders
  // upright, the g of light must not reach the l of flag
  const lh = tall ? room / (n + 1.18) : (room - 0.05 * fh * (n - 1)) / n, lead = tall ? lh * 0.3 : 0.05 * fh, soft = tall ? 0.3 : 1;
  // the cloth runs off the page, but the words stop short of it so that all of them can be read
  const words = Math.min(fw - pad * 2, W - s.rail - sx - pad - fh * 0.01);
  const wg = wgOf(s.F) + 60, kx = TAU / (tall ? W * 0.9 : W * 0.46);
  // One fold runs down the flag, and on it the letters are seen edge-on. The cloth is measured from
  // the hoist, which never moves, and the steepest foreshortening of fold and wave together stays
  // short of 1, so cloth can turn away from us but never fold back through itself (tools/cloth.mjs).
  const cw = fw * (tall ? 0.16 : 0.1), run = sx + fw * (((t * 0.17 + 0.16) % 1.6) - 0.25), fold = cw * (tall ? 0.2 : 0.44);
  const warp = (x: number, y: number) => {
    const u = Math.max(0, (x - sx) / fw), g = s.gust(x, y);
    const free = 1 - Math.exp(-u * 5);
    const ph = (x - sx) * kx - t * 3.1 + (y - top) * kx * 0.5;
    const amp = fh * (0.05 + 0.035 * g) * free * (tall ? 0.62 : 1);
    const droop = fh * 0.4 * Math.pow(u, 1.4) * clamp(1.05 - lift - g * 0.6, -0.1, 1);
    const flick = Math.sin(ph * 2.7 + 1.1 + noise(t * 0.7) * 1.4) * fh * 0.006 * free * (1 + 3 * g) * (tall ? 0.45 : 1);
    const slant = (y - top) * 0.3, th = Math.tanh((x - run + slant) / cw), past = th - Math.tanh((sx - run + slant) / cw), crest = (1 - th * th) * Math.min(1, u * 7);
    q.y = y + Math.sin(ph) * amp + flick + droop - crest * fh * 0.13 * soft + past * fh * 0.02;
    q.x = x + Math.cos(ph) * amp * 0.28 - droop * 0.3 - past * fold;
  };
  c.beginPath();
  const N = 160, M = 24, x1 = sx + fw, y1 = top + fh;
  for (let i = 0; i <= N; i++) { warp(sx + (fw * i) / N, top); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
  for (let i = 1; i <= M; i++) { warp(x1, top + (fh * i) / M); c.lineTo(q.x, q.y); }
  for (let i = N; i >= 0; i--) { warp(sx + (fw * i) / N, y1); c.lineTo(q.x, q.y); }
  c.closePath();
  const pw = tall ? W * 0.03 : W * 0.02; c.rect(sx - pw - W * 0.005, -10, pw, H + 20);
  c.fill();
  c.fillStyle = s.field;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const size = lh / CAP, y = top + pad + lh + i * (lh + lead) + (tall && i === n - 1 ? lh * 0.28 : 0);
    const [wd, k] = fitWidth(text[i], wg, words / size);
    const l = setLine(text[i], wg, wd);
    for (let j = 0; j < l.ch.length; j++) put(c, glyph(l.ch[j], wg, wd, 0.035), sx + pad + l.x[j] * size * k, y, size, warp, k);
  }
  c.fill();
  c.fillStyle = s.ink;
}
