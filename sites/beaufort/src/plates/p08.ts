import { glyph, setLine, put, stamp, q, fitWidth, CAP } from '../type';
import { type Scene, wgOf, rnd, noise, clamp, free } from '../scene';

// Gale: breaks twigs off trees. Each letter is strained, then snaps along a jagged line, and the
// upper half goes.
function crack(c: CanvasRenderingContext2D, x: number, y: number, len: number, tilt: number, seed: number, up: boolean, R: number) {
  const N = 11;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = (i / N - 0.5) * len, j = (rnd(seed + i * 7) - 0.5) * len * 0.12 * (i % 2 ? 1 : -1) + u * tilt;
    i ? c.lineTo(x + u, y + j) : c.moveTo(x + u, y + j);
  }
  c.lineTo(x + len / 2, y + (up ? -R : R)); c.lineTo(x - len / 2, y + (up ? -R : R)); c.closePath();
}

export function p08(s: Scene) {
  const { c, W, H, tall, t } = s;
  const rows = tall ? ['twi', 'gs'] : ['twigs'];
  const wg = wgOf(s.F) + 120;
  const go = clamp(0.62 + s.k * 0.75, 0, 1.1);
  const lh = tall ? (s.a1 - s.bar * 0.6) * 0.365 : H * (s.solo ? 0.5 : 0.56);
  rows.forEach((w, r) => {
    const size = lh / CAP, [wd, k] = fitWidth(w, wg, (W - s.rail + (s.solo ? 0 : W * 0.02) - lh * 0.07) / size);
    const l = setLine(w, wg, wd), y = tall ? s.bar * 0.6 + (s.a1 - s.bar * 0.6) * 0.45 + r * lh * 1.2 : H * 0.70;
    for (let i = 0; i < l.ch.length; i++) {
      const seed = 31 + i * 17 + r * 90, x = (s.solo ? 0 : -W * 0.02) + l.x[i] * size * k, adv = l.w[i] * size * k, cx = x + adv / 2;
      const g = glyph(l.ch[i], wg, wd, 0.05), gu = s.gust(cx, y - lh / 2);
      const d = clamp(go * 1.5 - rnd(seed) * 0.55 + gu * 0.8, 0, 2.4);
      const sh = 0.06 + 0.04 * Math.sin(t * 7 + i) + gu * 0.12;
      const warp = (px: number, py: number) => { const v = Math.max(0, (y - py) / lh); q.x = px + v * v * lh * sh; q.y = py + v * v * lh * sh * 0.12; };
      const yc = y - lh * (0.36 + rnd(seed + 1) * 0.22), tilt = -0.32 + rnd(seed + 2) * 0.5, len = adv * 2.2 + lh * 0.4;
      c.save(); crack(c, cx, yc, len, tilt, seed, false, H * 1.4); c.clip(); c.beginPath(); put(c, g, x, y, size, warp, k); c.fill(); c.restore();
      const e = d * d, fl = Math.sin(t * 5 + seed) * 0.02;
      c.save();
      c.translate(cx + lh * (0.03 * d + 0.16 * e) + fl * lh, yc - lh * (0.05 * d + 0.075 * e));
      c.rotate(0.1 * d + 0.2 * e * (rnd(seed + 5) + 0.2) + fl); c.translate(-cx, -yc);
      crack(c, cx, yc, len, tilt, seed, true, H * 1.4); c.clip(); c.beginPath(); put(c, g, x, y, size, warp, k); c.fill(); c.restore();
    }
  });
  // the twigs already on their way
  c.beginPath();
  const N = tall ? 26 : 46, bits = 'yltifrkvj';
  for (let i = 0; i < N; i++) {
    const sp = 0.16 + rnd(i) * 0.3, u = (rnd(i + 50) + t * sp + s.k * 0.4) % 1.0, yy = rnd(i + 90) * H;
    const x = -0.1 * W + u * 1.2 * W, sz = (0.018 + 0.05 * rnd(i + 20) ** 2) * (tall ? W * 1.6 : W);
    const by = yy + noise(u * 5, i) * H * 0.05 - u * H * 0.08;
    if (free(s, x, by, sz * 1.1)) stamp(c, glyph(bits[i % bits.length], 420, 60, 0.3), x, by, sz, t * (2 + rnd(i) * 3) + i, 0.12, -0.3);
  }
  c.fill();
}
