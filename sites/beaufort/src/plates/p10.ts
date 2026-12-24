import { glyph, fitWidth, setLine, put, q, CAP } from '../type';
import { type Scene, rnd, clamp, wgOf, inked, lerp, ss } from '../scene';

// Storm: trees uprooted. Heavy letters go over and bring their roots up with them.
type P = [number, number, number];
const roots = new Map<number, P[][]>();
/** Root threads below a letter, in units of its width: x, y, half thickness. */
function rootsOf(seed: number): P[][] {
  let r = roots.get(seed);
  if (r) return r;
  r = [];
  const grow = (x: number, y: number, a: number, th: number, len: number, d: number, id: number) => {
    const line: P[] = [[x, y, th]], N = 9;
    for (let i = 1; i <= N; i++) {
      a += (rnd(id * 31 + i) - 0.5) * 0.75; a = lerp(a, Math.PI / 2, 0.04);
      x += (Math.cos(a) * len) / N; y += (Math.sin(a) * len) / N;
      line.push([x, y, th * (1 - i / N) + 0.0025]);
      if (d < 2 && (i === 3 || i === 5 || i === 7)) grow(x, y, a + (rnd(id * 7 + i) > 0.5 ? 0.75 : -0.75), th * (1 - i / N) * 0.8, len * 0.5, d + 1, id * 3 + i * 11 + 1);
    }
    r!.push(line);
  };
  const n = 7;
  for (let i = 0; i < n; i++) { const u = i / (n - 1); grow((u - 0.5) * 0.62, 0, Math.PI * (0.94 - 0.88 * u), 0.05 + 0.03 * rnd(seed + i), 0.55 + 0.4 * rnd(seed + i * 3), 0, seed + i * 5 + 1); }
  roots.set(seed, r);
  return r;
}

export function p10(s: Scene) {
  const { c, W, H, tall, t } = s;
  const rowsT = tall ? [{ w: 'tre', y: (s.a0 + (H - s.a0) * 0.42) / H, h: ((H - s.a0) * 0.3) / H }, { w: 'es', y: s.bar ? 0.865 : 0.9, h: ((H - s.a0) * 0.3) / H }] : [{ w: 'trees', y: 0.82, h: Math.min(0.44, (0.79 - s.a0 / H) * (H < 760 ? 0.68 : 0.76), s.solo ? 0.36 : 1) }];
  const wg = wgOf(s.F) + 60;
  rowsT.forEach((row, ri) => {
    const G = H * row.y, lh = H * row.h, size = lh / CAP;
    c.fillStyle = s.ink; c.beginPath();
    const last = ri === rowsT.length - 1;
    // upright, the first row has been torn clean out and lies on the second
    if (last) c.rect(s.solo ? -W * 2 : 0, G, W * 3, H);
    c.fill();
    const word = row.w.toUpperCase();
    const [wd, k] = fitWidth(word, wg, (W * (tall ? (ri ? 0.74 : 0.8) - (s.bar ? 0.05 : 0) : s.solo ? 0.62 : 0.84)) / size), l = setLine(word, wg, wd);
    const x0 = W * (tall ? (ri ? 0.1 : 0.03) : s.solo ? 0.05 : 0.01);
    const at = (i: number) => {
      const n = l.ch.length, u = tall ? (ri * 3 + i) / 4 : i / (n - 1), cx = x0 + (l.x[i] + l.w[i] / 2) * size * k, g = s.gust(cx, G - lh / 2);
      const shake = Math.sin(t * (4 + rnd(i)) + i * 2) * 0.012;
      return { cx, a: clamp((0.62 + s.k * 0.5) * (0.12 + 1.7 * (tall ? [0.14, 0.36, 0.5, 0.16, 0.42][ri * 3 + i] : s.solo ? [0.1, 0.22, 0.34, 0.46, 0.6][i] : [0.16, 0.52, 0.3, 0.82, 0.6][i])) + shake + g * (tall ? 0.42 : [0.5, 0.34, 0.6, 0.5, 0.72][i]), 0, 1.5), u };
    };
    // the holes they leave
    c.fillStyle = s.field; c.beginPath();
    if (last) for (let i = 0; i < l.ch.length; i++) {
      const { cx, a } = at(i), w = l.w[i] * size * k, d = clamp(a * 1.5) * w * 0.36, n = 9;
      c.moveTo(cx - w * 0.62, G - 1);
      for (let j = 1; j < n; j++) { const u = j / n; c.lineTo(cx - w * 0.62 + u * w * 1.02, G + Math.sin(u * Math.PI) * d * (0.8 + 0.4 * rnd(i * 9 + j))); }
      c.lineTo(cx + w * 0.4, G - 1); c.closePath();
    }
    c.fill();
    c.fillStyle = s.ink;
    for (let i = l.ch.length - 1; i >= 0; i--) {
      const { cx, a } = at(i), w = l.w[i] * size * k, hx = cx + w * 0.42, co = Math.cos(a), si = Math.sin(a), lift = si * w * 0.12;
      const warp = (x: number, y: number) => { const v = Math.max(0, G - y) / lh, dx = x - hx + v * v * lh * 0.05, dy = y - G; q.x = hx + dx * co - dy * si; q.y = G + dx * si + dy * co - lift - s.gust(cx, G) * lh * (i > 1 || tall ? 0.13 : 0.05); };
      // roots that reach up towards the caption turn aside before it, and still end in points
      const near = H * 0.07, sky = s.a0 + H * 0.015;
      const root = (x: number, y: number) => {
        warp(x, y);
        if (s.a0 && q.y < sky + near) { const f = 1 - ss(0, W * 0.05, q.x - s.cap.x - s.cap.w), y2 = sky + near * Math.exp((q.y - sky - near) / near); q.y += (y2 - q.y) * f; }
      };
      c.beginPath();
      for (const line of rootsOf(i * 13 + ri * 50 + 2)) {
        const m = line.length;
        for (let j = 0; j < m; j++) { const p = line[j]; root(cx + (p[0] - p[2]) * w, G - 3 + p[1] * w * 0.8 ); j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }
        for (let j = m - 1; j >= 0; j--) { const p = line[j]; root(cx + (p[0] + p[2]) * w, G - 3 + p[1] * w * 0.8 + p[2] * w * 0.5); c.lineTo(q.x, q.y); }
        c.closePath();
      }
      c.fill();
      c.beginPath(); put(c, glyph(l.ch[i], wg, wd, 0.06), x0 + l.x[i] * size * k, G, size, warp, k);
      inked(s, tall ? 5 * (W / 390) : 8);
    }
  });
}
