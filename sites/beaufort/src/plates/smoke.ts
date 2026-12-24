import { glyph, setLine, stamp } from '../type';
import { type Scene, noise, clamp } from '../scene';

/** Where the last thread stopped, and which way it was going, so that another can carry on. */
export const tip = { x: 0, y: 0, th: 0 };
/** A thread of smoke: a line of letters climbing from (x, y), leaning over as the wind takes it. */
export function smoke(s: Scene, text: string, x: number, y: number, size: number, wg: number, wd: number,
  lean: number, soon: number, curl: number, speed: number, seed: number, spread = 0, reach = 1e9, fade = 0, from = 0, hide = 0) {
  const { c, W, H, t } = s;
  const l = setLine(text, wg, wd, 0.06), LW = l.width + 0.35;
  const shift = ((t * speed) / size) % LW;
  // walk up the thread, dropping each letter where its pen position falls
  let u = 0, i = 0, copy = Math.floor(-shift / LW) , px = x, py = y;
  let next = copy * LW + shift + l.x[0];
  while (next < 0) { if (++i >= l.ch.length) { i = 0; copy++; } next = copy * LW + shift + l.x[i]; }
  let step = 0.3;
  // smoke goes round the caption: up its right side on wide pages, along beneath it on upright ones
  const { cap } = s, wall = cap.x + cap.w + size * 1.4, roof = cap.y + cap.h + size * (spread > 0 ? 4.2 : 1.6); // each thread its own height
  for (let n = 0; n < 6000; n++) {
    const d = u * size, g = s.gust(px, py);
    let th = from + lean * (1 - Math.exp(-d / soon)) + g * 1.15 * (1 - Math.exp(-d / (H * 0.12)))
      + curl * Math.min(1, d / (H * 0.35)) * noise(d / (H * 0.2) - t * (speed / (H * 0.2)) , seed) + spread * Math.min(1, d / (H * 0.5));
    if (cap.h) {
      if (!s.tall) { if (py > cap.y - size * 3 && py < roof + size * 4) th = Math.max(th, 0.55 * clamp((wall + size * 5 - px) / (size * 5))); }
      else if (px < wall && py > roof - size) th = Math.max(th, 1.5 * clamp((roof + size * 5 - py) / (size * 5)));
    }
    th = Math.min(th, 1.56); // blown flat, but smoke never sinks
    if (u >= next) {
      const ch = l.ch[i];
      const thin = fade && d > reach ? 1 - (d - reach) / fade : 1;
      if (thin <= 0.12 || (!fade && d > reach)) { tip.x = px; tip.y = py; tip.th = th; break; }
      if (ch !== ' ' && d >= hide) stamp(c, glyph(ch, wg, wd, 0.26), px, py, size * thin, th - Math.PI / 2, 0, -0.25);
      if (++i >= l.ch.length) { i = 0; copy++; }
      next = copy * LW + shift + l.x[i];
    }
    step = Math.max(0.04, Math.min(0.36, next - u)); // straight to the next letter when it is near
    px += Math.sin(th) * step * size; py -= Math.cos(th) * step * size; u += step;
    if (cap.h && !s.tall && py > cap.y - size * 2 && py < roof) px = Math.max(px, wall);
    if (cap.h && s.tall && px < wall && y > roof) py = Math.max(py, roof);
    if (py < -size * 2 || px > W + size * 2 || px < -size * 2) break;
  }
}
