import { glyph, stamp, CAP } from '../type';
import { type Scene, rnd, clamp, noise, ss } from '../scene';

// Strong gale: chimney-pots and slates removed. A pitched roof with a letter on every slate.
const COURSE = ['slates', 'removed', 'chimney', 'pots', 'slates', 'removed', 'chimney', 'pots'];
const TEXT = 'slates removed chimney-pots and ';
export function p09(s: Scene) {
  const { c, W, H, tall, t } = s;
  const a = tall ? -0.4 : -0.33, co = Math.cos(a), si = Math.sin(a);
  const w = tall ? (s.bar ? W * 0.124 : W * 0.142) : s.solo ? W * 0.124 : W * 0.122, h = w * 1.3, ov = h * 0.86, gap = w * 0.035;
  const ox = -W * 0.08, oy = tall ? s.a0 + W * 0.42 + h * 0.9 : s.solo ? H * 0.62 : H * 0.8;
  const cols = Math.ceil((W * 1.3) / w) + 1, rows = tall ? 16 : 9;
  const narrow = tall || s.solo;
  const go = 0.5 + s.k * 0.6;
  c.save(); c.translate(ox, oy); c.rotate(a);
  // battens under the slates
  c.beginPath();
  for (let r = 0; r < rows; r++) c.rect(s.solo ? w * 0.6 : -w * 2, r * ov + ov * 0.42, W * 2, Math.max(1.5, w * 0.03));
  c.fill(); c.restore();
  for (let pass = 0; pass < 2; pass++) for (let r = rows - 1; r >= 0; r--) for (let i = -1; i < cols; i++) {
    const seed = r * 97 + i * 7 + 13, lx = (i + (r % 2) * 0.5 + 0.5) * w, ly = r * ov + h / 2;
    const px = ox + lx * co - ly * si, py = oy + lx * si + ly * co;
    if (px < (s.solo ? w * 0.55 : -w * 2) || px > W + w * 2) continue;
    const u = px / W, g = s.gust(px, py);
    // slates go from the eaves of the top courses first, in runs
    const run = noise(i * 0.55 + r * 0.4, 3) * 0.5 + 0.5;
    // the gust has opened one furrow, from the ridge down
    const furrow = Math.exp(-(((i + (r % 2) * 0.5) - (tall ? 3.4 : s.solo ? 5 : 6.4) - r * 0.6) ** 2) / (tall ? 0.7 : 1.1)) * (r < 3 ? 1 : 0) * go * (tall ? 1.3 : 2.1);
    // on a narrow roof every course is one word, starting from the first slate that shows, and at rest
    // only the slates after the word (and its last letter) have gone
    let ch = TEXT[((r * 11 + i) % TEXT.length + TEXT.length) % TEXT.length], hold = 1;
    if (narrow) {
      const word = COURSE[r % COURSE.length], at = i - Math.ceil((w * 0.25 - ox + (r * ov + h / 2) * si) / (w * co) - (r % 2) * 0.5 - 0.5);
      ch = word[at] ?? ' '; hold = at < word.length - (r ? 0 : 1) ? 0 : at === word.length - 1 ? 0.6 : 2 + r * 0.8;
    }
    const d = clamp((furrow * (1 - r * 0.12) + go * 1.5 * Math.max(0, 1.12 - r * 0.36) * (0.55 + 0.6 * u)) * hold - (run * 0.95 + rnd(seed) * 0.28) * (hold ? 1 : 0.35) + g * 0.8, 0, 1.25 + g * 0.5);
    if ((d > 0) !== (pass === 1)) continue;
    const e = d * d, fl = d > 0 ? Math.sin(t * (3 + rnd(seed) * 2) + seed) * 0.05 : Math.max(0, noise(t * 6, seed)) * 0.012 * (r < 3 ? 1 : 0.2);
    const x = px + d * w * 0.9 + e * w * (1.7 + 1.6 * rnd(seed + 1)); let y = py - d * w * 0.55 - e * w * (1.0 + 2.1 * rnd(seed + 2)) + fl * w * 2;
    // under the caption, not over it; the floor eases away once a slate is past its edge
    if (d > 0 && s.a0) y += Math.max(0, s.a0 + w * 0.75 - y) * (1 - ss(0, w * 2, x - w * 0.8 - s.cap.x - s.cap.w));
    const rot = a + fl + d * (0.35 + rnd(seed + 3) * 1.1), flat = 1 - 0.55 * Math.abs(Math.sin(d * 2.2 + (d > 0 ? t * 1.3 * rnd(seed + 4) : 0))) * Math.min(1, d);
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, flat);
    c.beginPath(); c.moveTo(-w / 2 + gap, -h / 2); c.lineTo(w / 2 - gap, -h / 2); c.lineTo(w / 2 - gap, h / 2 - w * 0.12); c.lineTo(w / 2 - gap - w * 0.12, h / 2);
    c.lineTo(-w / 2 + gap + w * 0.12, h / 2); c.lineTo(-w / 2 + gap, h / 2 - w * 0.12); c.closePath();
    c.fillStyle = s.ink; c.strokeStyle = s.field; c.lineWidth = gap * 1.6; c.stroke(); c.fill();
    if (ch !== ' ') {
      const G = glyph(ch, 800, 104, 0.12), size = (w * 0.80) / Math.max(0.62, G.adv + 0.04);
      c.fillStyle = s.field; c.beginPath(); stamp(c, G, 0, h * 0.24, Math.min(size, h * 0.62 / CAP), 0, G.adv / 2, 0); c.fill();
    }
    c.restore();
  }
  c.fillStyle = s.ink;
}
