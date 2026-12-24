import { PLATES } from './book';
import { FORCES, wght, wdth, barb } from './data';
import { INKS } from './inks';
import { setLine, textPath } from './type';
import { gustOf, type Snap } from './wind';
import { openArea, type Scene, type Box } from './scene';

const TOP = new Set([1, 4, 5, 9, 10]);

/** Wrapped text from the same outlines. Returns the y after the last line. */
function para(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, wg: number, wd: number, maxW: number, lead: number, draw = true) {
  let line = '';
  const out = (l: string) => { if (draw) { c.save(); c.translate(x, y); c.scale(size, size); const p = textPath(l, wg, wd); c.lineWidth = 0.34; c.lineJoin = 'round'; c.stroke(p); c.fill(p); c.restore(); } y += size * lead; };
  for (const w of text.split(' ')) {
    const n = line ? line + ' ' + w : w;
    if (setLine(n, wg, wd).width * size > maxW && line) { out(line); line = w; } else line = n;
  }
  if (line) out(line);
  return y;
}

/** The plate at 2:3 with its force, words and date, caught in whatever wind `snap` holds. */
export function drawPoster(c: CanvasRenderingContext2D, W: number, H: number, n: number, t: number, snap: Snap, date: string, chosen: boolean) {
  const f = FORCES[n], [field, ink] = INKS[n], u = W / 390, x = (n === 6 ? 50 : 22) * u; // the telegraph pole stands in the margin
  const colW = W - x - 22 * u;
  const words = (y0: number, draw: boolean) => {
    let y = y0 + 24 * u;
    y = para(c, 'Force ' + n, x, y, 27 * u, Math.max(200, wght(n)), wdth(n), colW, 1.06, draw);
    y = para(c, f.name, x, y, 27 * u, Math.max(200, wght(n)), wdth(n), colW, 1.06, draw) + 2 * u;
    y = para(c, f.kn + ', ' + f.kmh, x, y, 12.5 * u, 420, 96, colW, 1.4, draw) + 5 * u;
    y = para(c, f.land, x, y, 14.5 * u, 560, 96, colW, 1.3, draw) + 3 * u;
    y = para(c, (chosen ? 'Seen from a window on ' : 'Printed on ') + date + '.', x, y, 11.5 * u, 420, 96, colW, 1.35, draw);
    return para(c, 'Beaufort, Fetch Press', x, y, 11.5 * u, 420, 96, colW, 1.35, draw) - 8 * u;
  };
  const h = words(0, false), y0 = n === 12 ? H / 2 - h / 2 : TOP.has(n) ? 20 * u : H - h - 18 * u;
  const cap: Box = { x, y: y0, w: colW, h };
  const s: Scene = { c, W, H, tall: true, F: n, k: 0, t, ink, field, cap, a0: 0, a1: H, bar: 0, solo: false, edge: 18 * u, rail: n === 11 ? 0 : 14 * u, eye: 0, lite: false, gust: (gx, gy) => gustOf(snap, gx, gy, W, H) };
  openArea(s);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  c.fillStyle = field; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = ink;
  PLATES[n](s);
  c.strokeStyle = field; c.fillStyle = ink; words(y0, true);
  // the station's own mark for this wind, as a map would draw it
  const z = 1.5 * u; c.save(); c.translate(W - 22 * u - 45 * z, y0 - 1 * u); c.scale(z, z);
  for (const rim of [true, false]) for (const m of barb(f.barb).matchAll(/<(path|circle)([^>]*)>/g)) {
    const at = (k: string) => new RegExp(`\\b${k}="([^"]*)"`).exec(m[2])?.[1] ?? '', p = m[1] === 'path' ? new Path2D(at('d')) : new Path2D();
    if (m[1] === 'circle') p.arc(+at('cx'), +at('cy'), +at('r'), 0, 7);
    c.lineJoin = 'round'; c.strokeStyle = rim ? field : ink; c.lineWidth = rim ? 6 : 1.7; c.stroke(p); if (!rim && m[2].includes('solid')) c.fill(p);
  }
  c.restore();
  c.restore();
}
