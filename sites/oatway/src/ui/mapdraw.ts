import type { Metro } from '../model/metro.ts';
import { clamp, type Pt } from '../model/util.ts';
import { LINES } from '../content.ts';

const FONT = "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', sans-serif";
export const font = (px: number, weight = 600) => `${weight} ${px}px ${FONT}`;

function rounded(c: CanvasRenderingContext2D, p: Pt[], r: number, sharp: boolean[]) {
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) if (sharp[i]) c.lineTo(p[i][0], p[i][1]); else c.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], Math.min(r, Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * 0.45, Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * 0.45));
  const e = p[p.length - 1]; c.lineTo(e[0], e[1]);
}

const mix = (a: Pt[], b: Pt[], k: number) => (k >= 1 ? b : a.map((p, i): Pt => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]));

/** The published map, drawn as vectors. Used on the dish, on the poster and in the PNG. */
export function drawMap(c: CanvasRenderingContext2D, m: Metro, at: { lines?: number; spread?: number; stops?: number; names?: number } = {}) {
  const { lines = 1, spread = 1, stops = 1, names = 1 } = at, w = m.stroke;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  if (lines > 0) {
    c.globalAlpha = lines; c.lineWidth = w;
    // Lines that share track start on top of each other and step aside.
    for (let i = m.courses.length - 1; i >= 0; i--) { const q = m.courses[i]; c.beginPath(); rounded(c, q.shared ? mix(q.base, q.path, spread) : q.path, w * 2.2, q.sharp); c.strokeStyle = LINES[q.line % LINES.length].color; c.stroke(); }
    c.globalAlpha = 1;
  }
  if (stops > 0) m.stops.forEach((s, i) => {
    const k = clamp(stops * (1 + m.stops.length * 0.12) - i * 0.12, 0, 1), e = 1 - (1 - k) ** 3, over = k < 1 ? 1 + 0.35 * Math.sin(k * Math.PI) : 1;
    if (k <= 0) return;
    const [x, y] = s.at;
    if (s.kind === 'change') for (const [r, col] of [[1.04, '#0c0d0d'], [0.68, '#fff']] as const) { c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(s.to[0] + 0.01, s.to[1]); c.lineWidth = w * 2 * r * e * over; c.strokeStyle = col; c.stroke(); }
    else { const a = s.kind === 'end' ? w * 1.35 * e : 0, b = w * (s.kind === 'end' ? 1.35 : 1.5) * e * over; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x - s.dir[0] * a, y - s.dir[1] * a); c.lineTo(x + s.dir[0] * b, y + s.dir[1] * b); c.lineWidth = w * (s.kind === 'end' ? 1.02 : 0.72); c.strokeStyle = LINES[s.line % LINES.length].color; c.stroke(); }
  });
  if (names > 0) for (const t of m.tags) {
    c.globalAlpha = names; const l = LINES[t.line % LINES.length]; c.fillStyle = l.color; c.fillRect(t.x, t.y, t.w, t.h);
    c.fillStyle = '#fff'; c.font = font(t.h * 0.66, 680); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(l.name, t.x + t.w / 2, t.y + t.h * 0.735);
  }
  c.restore();
}
/** Sizes of the line name plates for a given text size. */
export function plates(px: number) { return { h: px * 1.36, w: LINES.map((l) => measure(l.name, px * 1.36 * 0.66, 680).w + px * 0.95) }; }

const meter = document.createElement('canvas').getContext('2d')!;
export function measure(name: string, px: number, weight = 600, padX = 0, padY = 0) {
  meter.font = font(px, weight);
  const w = (s: string) => meter.measureText(s).width + padX * 2, two = splitName(name);
  return { w: w(name), h: px * 1.16 + padY * 2, w2: two ? Math.max(w(two[0]), w(two[1])) : w(name), h2: px * 2.24 + padY * 2 };
}
export function splitName(name: string): [string, string] | null {
  const p = name.trim().split(/\s+/); if (p.length < 2) return null;
  let best = 1, b = 1e9; for (let i = 1; i < p.length; i++) { const d = Math.abs(p.slice(0, i).join(' ').length - p.slice(i).join(' ').length); if (d < b) { b = d; best = i; } }
  return [p.slice(0, best).join(' '), p.slice(best).join(' ')];
}
