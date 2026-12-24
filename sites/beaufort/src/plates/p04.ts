import { glyph, setLine, stamp, textPath } from '../type';
import { type Scene, rnd, noise, clamp, ss } from '../scene';

// Moderate breeze: raises dust and loose paper. A page of small print loses pieces of itself: they
// turn over and show their inked backs. Its full stops and commas blow along the ground as grit.
const PRINT = 'raises dust and loose paper small branches are moved calm smoke rises vertically direction of wind shown by smoke drift but not by wind vanes wind felt on face leaves rustle ordinary vanes moved by wind leaves and small twigs in constant motion wind extends light flag raises dust and loose paper small branches are moved small trees in leaf begin to sway crested wavelets form on inland waters large branches in motion whistling heard in telegraph wires umbrellas used with difficulty whole trees in motion inconvenience felt when walking against the wind breaks twigs off trees generally impedes progress ';
interface Scrap { x: number; y: number; w: number; h: number; id: number; words: { t: string; x: number; y: number }[]; /** lying in the page, and torn out about its own middle */ flat: Path2D; torn: Path2D }
const LEAD = 1.2;
const memo = new Map<string, Scrap[]>();

/** Set the page, then cut it into scraps a few words wide and three lines deep. */
function page(rows: number, em: number, across: number, wg: number, wd: number): Scrap[] {
  const key = rows + '/' + em.toFixed(1);
  let m = memo.get(key);
  if (m) return m;
  if (memo.size > 12) memo.clear();
  const words = PRINT.trim().split(' '), sp = setLine('n n', wg, wd).width - 2 * setLine('n', wg, wd).width;
  const map = new Map<number, Scrap>();
  let w = 0;
  for (let r = 0; r < rows; r++) {
    let x = 0.4;
    while (x < em) {
      const t = words[w++ % words.length], ww = setLine(t, wg, wd).width, by = Math.floor(r / 3);
      const bx = Math.floor(((x + ww / 2) / em) * across + (by % 2) * 0.4), id = by * 40 + bx;
      let s = map.get(id);
      if (!s) map.set(id, (s = { x: 1e9, y: 0, w: -1e9, h: 0, id, words: [], flat: new Path2D(), torn: new Path2D() }));
      s.words.push({ t, x, y: r }); s.x = Math.min(s.x, x); s.w = Math.max(s.w, x + ww);
      s.y = by * 3; x += ww + sp;
    }
  }
  m = [...map.values()];
  // one path to a scrap: a fill for every word is what makes a page of small print slow
  for (const s of m) {
    s.w -= s.x;
    for (const w of s.words) {
      const p = textPath(w.t, wg, wd);
      s.flat.addPath(p, new DOMMatrix([1, 0, 0, 1, w.x, w.y * LEAD]));
      s.torn.addPath(p, new DOMMatrix([0.97, 0, 0, 0.97, w.x - s.x - s.w / 2, (w.y - s.y) * LEAD * 0.86 - 0.12]));
    }
  }
  memo.set(key, m);
  return m;
}

export function p04(s: Scene) {
  const { c, W, H, tall, t } = s;
  const wg = 430, wd = 100, size = tall ? W * 0.058 : s.solo ? W * 0.036 : W * 0.0225, L = LEAD;
  const top = Math.max(H * 0.45, s.a0 + H * (tall ? 0.15 : 0.13)), rows = Math.round((H * 0.93 - top) / (size * L)), em = W / size;
  const list = page(rows, em, tall ? 2.3 : s.solo ? 3.2 : 5, wg, wd), go = 0.5 + s.k * 0.5;
  c.save(); c.scale(size, size);
  const T = top / size;
  const loose = (p: Scrap) => {
    const u = (p.x + p.w / 2) / em, v = p.y / rows;
    return clamp(go * 1.75 * (u * 0.85 + (1 - v) * 0.5 - 0.22) - rnd(p.id + 9) * 0.6 + s.gust(u * W, top) * 0.8, 0, 1.35);
  };
  for (const p of list) if (loose(p) <= 0) { c.save(); c.translate(0, T); c.fill(p.flat); c.restore(); }
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i], k = loose(p), id = p.id;
    if (k <= 0) continue;
    const ph = (p.x + p.w / 2) / em, bob = Math.sin(t * 1.7 + id) * 0.05 + noise(t * 0.9, id) * 0.06, e = k * k;
    let cx = p.x + p.w / 2 + (k * 0.10 + e * 0.12 * rnd(id + 6)) * em; let cy = T + p.y * L + 0.8 - (k * (0.14 + 0.26 * rnd(id + 7)) + e * 0.13 + bob * 0.05 * k) * (H / size);
    const rot = (rnd(id + 2) - 0.66) * 1.1 * k + bob * Math.min(1, k * 3), sc = 1 + e * (0.2 + (tall ? 0.7 : 1.5) * rnd(id + 4) ** 2 + 0.3 * ph);
    const hw = p.w / 2 + 0.55, reach = sc * (hw * Math.abs(Math.sin(rot)) + 1.6);
    // paper may fly anywhere but over the caption
    if (s.solo) cx = Math.max(cx, sc * hw + 0.4);
    cy += Math.max(0, s.a0 / size + reach - cy) * (1 - ss(0, W * 0.12, (cx - sc * hw) * size - s.cap.x - s.cap.w));
    const h0 = -1.35, h1 = 2.1, curl = 0.35 * Math.min(1, k * 2) * Math.sin(t * 2.3 + id * 1.3);
    c.save(); c.translate(cx, cy); c.rotate(rot); c.transform(1, bob * 0.6, bob * 1.4 - 0.12 * k, 1 - 0.18 * Math.min(1, k), 0, 0); c.scale(sc, sc);
    c.beginPath(); c.moveTo(-hw, h0);
    c.bezierCurveTo(-hw * 0.4, h0 - curl, hw * 0.3, h0 + curl, hw, h0 + curl * 0.6); c.lineTo(hw - 0.12, h1 + curl * 0.6);
    c.bezierCurveTo(hw * 0.3, h1 + curl, -hw * 0.4, h1 - curl, -hw + 0.1, h1); c.closePath();
    c.strokeStyle = s.field; c.lineWidth = 0.22; c.stroke(); c.fill();
    c.fillStyle = s.field;
    c.fill(p.torn);
    c.fillStyle = s.ink; c.restore();
  }
  c.restore();
  // grit
  c.beginPath();
  const D = s.lite ? 130 : 260, marks = '.,.;.:.,';
  for (let i = 0; i < D; i++) {
    const sp = 0.10 + rnd(i) * 0.2, u = (rnd(i + 400) + t * sp + s.k * 0.3) % 1, up = -Math.log(1 - rnd(i + 900) * 0.99) * 0.03;
    const hop = Math.abs(Math.sin(u * (9 + rnd(i) * 9) + i)) * 0.03, x = -0.05 * W + u * 1.1 * W, y = H * (1.0 - up * (0.3 + 1.6 * u) - hop);
    const z = (0.03 + 0.10 * rnd(i + 70) ** 5) * (tall ? H * 0.6 : H);
    stamp(c, glyph(marks[i % 8], 640, 120, 0.3), x, y - s.gust(x, y) * H * 0.2 * rnd(i + 31), z, t * (3 + 5 * rnd(i + 8)) + i, 0.12, -0.08);
  }
  c.fill();
}
