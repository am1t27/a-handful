import { glyph, setLine, put, q, CAP } from '../type';
import { type Scene, rnd, noise, streak, ss, inked } from '../scene';

// Hurricane: everything streams sideways, in Beaufort's own words. Lines cross and
// overrun each other, and lose half their words. They part round the caption the way water parts round a stone, and round the eye when it opens.
const SAY = ['that which no canvas could withstand ', 'devastation ', 'the air is filled with foam and spray ', 'hurricane '];

export function p12(s: Scene) {
  const { c, W, H, tall, t } = s;
  // [top, height, words, speed, slope]: small lines first, then the big ones run over them
  const bands = tall
    ? [[0.0, 0.03, 0, 1.6, -0.05], [0.115, 0.026, 2, 2, 0.1], [0.23, 0.034, 0, 1.4, -0.12], [0.335, 0.024, 2, 2.2, 0.06], [0.64, 0.03, 0, 1.7, 0.1], [0.76, 0.026, 2, 2.1, -0.14], [0.87, 0.036, 0, 1.5, 0.05], [0.96, 0.026, 2, 2, -0.08],
      [-0.03, 0.125, 1, 0.9, 0.07], [0.09, 0.15, 3, 0.7, -0.13], [0.235, 0.13, 1, 1.0, 0.05], [0.62, 0.14, 3, 0.8, 0.12], [0.735, 0.16, 1, 0.65, -0.11], [0.885, 0.14, 3, 0.95, 0.06]]
    : [[0.01, 0.045, 2, 1.5, 0.06], [0.2, 0.03, 0, 2.1, -0.16], [0.33, 0.05, 2, 1.4, 0.05], [0.47, 0.026, 0, 2.3, -0.08], [0.6, 0.045, 0, 1.6, 0.14], [0.74, 0.03, 2, 2.1, -0.1], [0.9, 0.05, 0, 1.4, 0.05],
      [-0.12, 0.32, 1, 0.6, 0.09], [0.14, 0.36, 3, 0.75, -0.17], [0.5, 0.38, 1, 0.5, 0.13], [0.76, 0.33, 3, 0.85, -0.08]];
  const cx = s.cap.x + s.cap.w / 2, cy = s.cap.y + s.cap.h / 2, rx = s.cap.w * 0.92 + H * 0.06, ry = s.cap.h * 0.5 + H * 0.035, E = H * 0.72;
  const eye = s.eye * 1.04;
  bands.forEach(([yt, h, si, sp, slope], b) => {
    const lh = h * H, size = lh / CAP, big = h > 0.09, wg = big ? 900 : 640 + rnd(b) * 260, wd = big ? (tall ? 170 : 200) : 160 + rnd(b + 3) * 40;
    const l = setLine(SAY[si], wg, wd), LW = l.width * size;
    const y = yt * H + lh, mid = y - lh / 2, side = mid < cy ? -1 : 1, eside = mid < H / 2 ? -1 : 1;
    let off = ((t * sp * W * (tall ? 1.6 : 1) + rnd(b + 1) * LW) % LW) - LW;
    const len = lh * (big ? 3.4 : 1.6) * (0.8 + 0.5 * s.k), pitch = big ? lh * 0.022 : lh * 0.07;
    c.beginPath();
    const warp = (x: number, yy: number) => {
      const g = s.gust(x, yy), n = q.n, u = x / W;
      // a long streak is a straight line, and would cut the corner across the caption
      const room = s.cap.h ? 0.18 + 0.82 * ss(cx + rx * 0.5, cx + rx * 1.5, x) : 1;
      let X = x + streak(yy, n, pitch, len * (1 + 1.5 * g) * room, b, t) + (y - yy) * 0.42;
      let Y = yy + Math.sin(u * 3.4 - 0.5 - t * 0.8 + yy / H * 1.6) * H * 0.03 + noise(u * 2.6 - t * 2.4, b >> 1) * H * 0.012 + (u - 0.5) * H * slope;
      // move the middle of the line aside and squeeze the letters about it, so none is cut through
      const local = yy - mid;
      if (s.cap.h > 0) {
        const a = (X - cx) / rx, R = a > -1.6 && a < 1.6 ? ry * Math.exp(-(a * a * a * a) * 0.55) * (1 - (a * a) / 2.56) : 0;
        if (R > 0) { const z = Math.max(0.2, 1 - R / E), raw = (Y - local - cy) * side, d = raw + Math.max(0, lh * 0.62 - raw) * ss(0, ry * 0.35, R); Y = cy + side * (R + d * z) + local * z; }
      }
      if (eye > 0) {
        const dx = X - W / 2;
        if (Math.abs(dx) < eye * 2.2) {
          const e = 1 - (dx / (eye * 2.2)) ** 2, R = eye * e * e, z = Math.max(0.2, 1 - R / (H * 1.1 + eye)), raw = (Y - local - H / 2) * eside, d = raw + Math.max(0, lh * 0.62 - raw) * ss(0, eye * 0.35, R);
          Y = H / 2 + eside * (R + d * z) + local * z;
        }
      }
      q.x = X; q.y = Y;
    };
    for (; off < W; off += LW) for (let i = 0; i < l.ch.length; i++) {
      const x = off + l.x[i] * size;
      if (l.ch[i] === ' ' || x > W + 20 || x + l.w[i] * size < -len * 1.5) continue;
      put(c, glyph(l.ch[i], wg, wd, big ? 0.018 : s.lite ? 0.2 : h > 0.04 ? 0.075 : 0.13), x, y, size, warp);
    }
    if (big) inked(s, H * 0.011); else c.fill();
  });
}
