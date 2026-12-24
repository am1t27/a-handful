// Everything printed: site plans, title faces, pattern. Drawn in one or two inks on a canvas, in page
// units, with the second ink slightly out of register, because it was printed and not rendered.
import { PAGE_H, PAGE_W } from './fold.ts';

export type Ctx = CanvasRenderingContext2D;
export const DISPLAY = '"Dela Gothic One"', TEXT = '"Familjen Grotesk Variable"';

function rng(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Press {
  r: () => number;
  constructor(public c: Ctx, public ink: string, public tint: string, seed = 1, public slip: [number, number] = [0.0022, -0.0016]) { this.r = rng(seed); c.lineCap = 'round'; c.lineJoin = 'round'; }
  path(p: [number, number][], close = true) { const c = this.c; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); }
  line(p: [number, number][], w = 0.0016, close = false, dash: number[] = []) { const c = this.c; c.strokeStyle = this.ink; c.lineWidth = w; c.setLineDash(dash); this.path(p, close); c.stroke(); c.setLineDash([]); }
  /** Second ink, out of register, with the unevenness of a hand roller. */
  flat(p: [number, number][], alpha = 1, color = this.tint) {
    const c = this.c; c.save(); c.translate(...this.slip); c.globalAlpha = alpha; c.globalCompositeOperation = 'multiply'; c.fillStyle = color; this.path(p); c.fill(); c.restore();
  }
  rect(x: number, y: number, w: number, h: number): [number, number][] { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  block(x: number, y: number, w: number, h: number, a = 0.5) { this.flat(this.rect(x, y, w, h), a); this.line(this.rect(x, y, w, h), 0.0013, true); }
  hatch(x: number, y: number, w: number, h: number, step = 0.012, lw = 0.0009) {
    const c = this.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = this.ink; c.lineWidth = lw; c.beginPath();
    for (let s = -h; s < w; s += step) { c.moveTo(x + s, y + h); c.lineTo(x + s + h, y); } c.stroke(); c.restore();
  }
  text(s: string, x: number, y: number, size: number, o: { font?: string; weight?: number; angle?: number; align?: CanvasTextAlign; color?: string; stretch?: number } = {}) {
    const c = this.c; c.save(); c.translate(x, y); c.rotate(o.angle ?? 0); c.scale(size / 100, size / 100);
    c.font = `${o.weight ?? 500} 100px ${o.font ?? TEXT}`; c.textAlign = o.align ?? 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = o.color ?? this.ink; c.fillText(s, 0, 0); c.restore();
  }
  tree(x: number, y: number, s: number) {
    const c = this.c, n = 9 + ((this.r() * 4) | 0), a0 = this.r() * 6; const p: [number, number][] = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, k = s * (0.8 + this.r() * 0.4); p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); }
    this.flat(p, 0.75);
    c.strokeStyle = this.ink; c.lineWidth = 0.0011; c.beginPath();
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2 - x, my = (a[1] + b[1]) / 2 - y; if (!i) c.moveTo(a[0], a[1]); c.quadraticCurveTo(x + mx * 1.45, y + my * 1.45, b[0], b[1]); }
    c.stroke(); c.fillStyle = this.ink; c.beginPath(); c.arc(x, y, s * 0.12, 0, 7); c.fill();
  }
  scale(x: number, y: number, unit: number, n: number, labels: string[]) {
    const c = this.c; c.fillStyle = this.ink;
    for (let i = 0; i < n; i++) { if (i % 2 === 0) c.fillRect(x + i * unit, y, unit, 0.007); c.lineWidth = 0.0012; c.strokeStyle = this.ink; c.strokeRect(x + i * unit, y, unit, 0.007); }
    labels.forEach((l, i) => this.text(l, x + i * unit * (n / (labels.length - 1)), y - 0.009, 0.02, { align: i ? 'center' : 'left' }));
  }
  north(x: number, y: number, s: number, angle = 0) {
    const c = this.c; c.save(); c.translate(x, y); c.rotate(angle); c.strokeStyle = this.ink; c.fillStyle = this.ink; c.lineWidth = 0.0015;
    c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, -s * 1.35); c.lineTo(s * 0.42, s * 0.5); c.lineTo(0, s * 0.2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, -s * 1.35); c.lineTo(-s * 0.42, s * 0.5); c.lineTo(0, s * 0.2); c.closePath(); c.stroke();
    this.text('N', 0, -s * 1.55, s * 0.9, { align: 'center', weight: 700 }); c.restore();
  }
  /** Fine wavy lines, for water and lawn. */
  waves(x: number, y: number, w: number, h: number, step = 0.014) {
    const c = this.c; c.strokeStyle = this.ink; c.lineWidth = 0.0009; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let j = y; j < y + h; j += step) { c.beginPath(); for (let i = x; i <= x + w; i += 0.012) { const q = j + Math.sin(i * 70 + j * 90) * 0.0022; if (i === x) c.moveTo(i, q); else c.lineTo(i, q); } c.stroke(); } c.restore();
  }
}

const W = PAGE_W, H = PAGE_H / 2;

type Plan = (p: Press, side: 1 | -1) => void;
/** Site plans, by spread. x runs across the spread from -1 to 1, z from -0.7 (top of the page) to 0.7. */
export const PLANS: Record<string, Plan> = {
  'hall-of-nations': (p, side) => {
    // No scale bar here: sources disagree about the size of the plan.
    const s = 0.5657;
    p.flat([[-s, 0], [0, -s], [s, 0], [0, s]], 0.5);
    const c = p.c; c.strokeStyle = p.ink; c.lineWidth = 0.0008; c.beginPath();
    for (let i = -7; i <= 7; i++) { const k = (i / 8) * s; c.moveTo((k - s) / 2 + 0, 0); }
    for (let i = 0; i <= 16; i++) { const t = i / 16; c.moveTo(-s + t * s, -t * s); c.lineTo(t * s, s - t * s); c.moveTo(-s + t * s, t * s); c.lineTo(t * s, -s + t * s); }
    c.stroke();
    p.line([[-s, 0], [0, -s], [s, 0], [0, s]], 0.0022, true);
    // The smaller halls beside it, linked by covered ways.
    const small: [number, number, number][] = [[0.7, -0.5, 0.17], [-0.72, 0.47, 0.19], [-0.74, -0.48, 0.13]];
    for (const [x, y, r] of small) { const d: [number, number][] = [[x - r, y], [x, y - r], [x + r, y], [x, y + r]]; p.flat(d, 0.7); p.line(d, 0.0018, true); c.lineWidth = 0.0008; c.beginPath(); for (let i = 1; i < 6; i++) { const t = i / 6; c.moveTo(x - r + t * r, y - t * r); c.lineTo(x + t * r, y + r - t * r); c.moveTo(x - r + t * r, y + t * r); c.lineTo(x + t * r, y - r + t * r); } c.stroke(); }
    p.line([[0.44, -0.24], [0.54, -0.34]], 0.012); p.line([[-0.44, 0.24], [-0.53, 0.33]], 0.012);
    for (const y of [-0.655, -0.615]) p.line([[-1, y], [1, y]], 0.0016);
    p.line([[-1, -0.635], [1, -0.635]], 0.0012, false, [0.02, 0.016]);
    for (const y of [0.6, 0.655]) p.line([[-1, y], [1, y]], 0.0016);
    for (let i = 0; i < 12; i++) { const x = -0.94 + i * 0.171; if (Math.abs(x) > 0.05) p.tree(x, 0.565 + p.r() * 0.01, 0.02 + p.r() * 0.008); }
    for (let i = 0; i < 9; i++) p.tree(0.86 + p.r() * 0.1, -0.2 + i * 0.075, 0.018 + p.r() * 0.012);
    for (let i = 0; i < 9; i++) p.tree(-0.95 + p.r() * 0.08, -0.26 + i * 0.07, 0.018 + p.r() * 0.012);
    for (let i = 0; i < 5; i++) p.tree(0.3 + i * 0.09, 0.42 + i * 0.012, 0.02 + p.r() * 0.01);
    p.text('Pragati Maidan', 0.6, 0.34, 0.034, { font: DISPLAY, weight: 400 });
    void side;
  },

  'crystal-palace': (p) => {
    // No scale bar: the plan is right in its length but drawn deeper than it was, so that the model can stand on it.
    const c = p.c;
    p.waves(-1, -0.7, 2, 0.085, 0.0095); const bank: [number, number][] = []; for (let i = 0; i <= 40; i++) bank.push([-1 + i * 0.05, -0.612 + Math.sin(i * 0.55) * 0.011]);
    c.save(); c.fillStyle = '#cfe2ec'; c.beginPath(); c.moveTo(-1, -0.55); bank.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(1, -0.55); c.closePath(); c.fill(); c.restore(); p.line(bank, 0.0022);
    p.text('The Serpentine', 0.42, -0.645, 0.032, { font: DISPLAY, weight: 400 });
    for (const [y, l] of [[-0.535, 'Rotten Row'], [0.585, 'South Carriage Drive']] as [number, string][]) { p.line([[-1, y], [1, y]]); p.line([[-1, y + 0.03], [1, y + 0.03]]); p.text(l, 0.6, y + 0.0225, 0.023); p.text(l, -0.62, y + 0.0225, 0.023); }
    p.line([[-1, 0.665], [1, 0.665]], 0.0012, false, [0.012, 0.01]);
    p.flat([[-0.9, -0.36], [-0.17, -0.36], [-0.17, -0.46], [0.17, -0.46], [0.17, -0.36], [0.9, -0.36], [0.9, 0.36], [0.17, 0.36], [0.17, 0.46], [-0.17, 0.46], [-0.17, 0.36], [-0.9, 0.36]], 0.6);
    p.hatch(-0.9, -0.36, 1.8, 0.72, 0.016); p.line([[-0.9, -0.36], [-0.17, -0.36], [-0.17, -0.46], [0.17, -0.46], [0.17, -0.36], [0.9, -0.36], [0.9, 0.36], [0.17, 0.36], [0.17, 0.46], [-0.17, 0.46], [-0.17, 0.36], [-0.9, 0.36]], 0.002, true);
    for (const s of [1, -1]) for (let i = 0; i < 26; i++) { const x = s * (0.24 + p.r() * 0.74), y = p.r() < 0.5 ? 0.425 + p.r() * 0.125 : -0.41 - p.r() * 0.09; if (s > 0 && y > 0.4 && x > 0.52 && x < 0.99) continue; p.tree(x, y, 0.014 + p.r() * 0.012); }
    p.line([[0.0, 0.47], [0.012, 0.52], [0.0, 0.585]], 0.0014); p.line([[0.04, 0.47], [0.052, 0.52], [0.04, 0.585]], 0.0014);
    p.north(0.94, 0.485, 0.022);
  },
  'pennsylvania-station': (p, side) => {
    const c = p.c;
    // Twenty-one tracks run in under the left page.
    if (side < 0) { c.strokeStyle = p.ink; for (let i = 0; i < 21; i++) { const y = -0.42 + i * 0.042; c.lineWidth = 0.0013; for (const d of [-0.0042, 0.0042]) { c.beginPath(); c.moveTo(-1, y + d); c.lineTo(-0.24, y + d); c.stroke(); } c.lineWidth = 0.0009; c.beginPath(); for (let x = -1; x < -0.24; x += 0.0105) { c.moveTo(x, y - 0.0078); c.lineTo(x, y + 0.0078); } c.stroke(); } for (let i = 0; i < 11; i++) p.flat(p.rect(-0.86, -0.41 + i * 0.077, 0.6, 0.019), 0.55); }
    for (const y of [-0.515, 0.515]) { const o = y + Math.sign(y) * 0.075; p.line([[-1, y], [1, y]], 0.0018); p.line([[-1, o], [1, o]], 0.0018); p.line([[-1, (y + o) / 2], [1, (y + o) / 2]], 0.0011, false, [0.03, 0.022]); for (let x = -0.97; x < 1; x += 0.166) { p.block(x, y > 0 ? o + 0.012 : -0.72, 0.146, y > 0 ? 0.12 : 0.118, 0.6); p.hatch(x, y > 0 ? o + 0.012 : -0.72, 0.146, y > 0 ? 0.12 : 0.118, 0.013); } }
    p.text('West 33rd Street', 0.3, -0.57, 0.026); p.text('West 31st Street', 0.2, 0.548, 0.026); p.text('West 31st Street', -0.72, 0.548, 0.026);
    p.line([[0.872, -0.51], [0.872, 0.51]], 0.0018); p.text('Seventh Avenue', 0.945, 0.2, 0.034, { angle: -Math.PI / 2 });
    p.flat(p.rect(0, -0.47, 0.84, 0.94), 0.35);
    for (const x of [0.978, 0.988]) p.line([[x, -0.5], [x, 0.5]], 0.0012);
    p.north(0.93, 0.44, 0.02);
  },
  'singer-building': (p) => {
    const c = p.c;
    const blocks: [number, number, number, number][] = [[-0.98, -0.68, 0.36, 0.28], [-0.98, -0.36, 0.36, 0.5], [-0.98, 0.18, 0.36, 0.33], [0.68, -0.68, 0.3, 0.28], [0.68, -0.36, 0.3, 0.42], [0.68, 0.1, 0.3, 0.41], [-0.52, -0.68, 0.46, 0.18], [0.0, -0.68, 0.56, 0.18]];
    for (const [x, y, w, h] of blocks) { p.block(x, y, w, h, 0.65); const n = 2 + ((p.r() * 3) | 0); for (let i = 1; i < n; i++) p.line([[x + (w * i) / n, y], [x + (w * i) / n, y + h]], 0.001); if (p.r() > 0.35) p.hatch(x, y, w / n, h, 0.013); }
    p.line([[-1, 0.545], [1, 0.545]], 0.0022); p.line([[-1, 0.675], [1, 0.675]], 0.0022);
    for (const y of [0.598, 0.606, 0.616, 0.624]) p.line([[-1, y], [1, y]], 0.0012);
    p.text('Broadway', 0.5, 0.588, 0.05, { font: DISPLAY, weight: 400 }); p.text('Broadway', -0.86, 0.588, 0.05, { font: DISPLAY, weight: 400 });
    p.text('Liberty Street', -0.545, 0.42, 0.03, { angle: -Math.PI / 2 }); p.text('Cortlandt Street', 0.63, 0.44, 0.03, { angle: -Math.PI / 2 }); p.text('Church Street', 0.6, -0.36 - 0.012, 0.024);
    p.line([[-0.5, 0.52], [-0.5, -0.44], [0.54, -0.44], [0.54, 0.52], [-0.5, 0.52]], 0.0016);
    c.save(); c.translate(0, 0.296); c.rotate(Math.PI / 4); p.flat(p.rect(-0.076, -0.076, 0.152, 0.152), 1); c.restore();
    p.north(-0.42, 0.46, 0.022, Math.PI / 2); p.scale(0.7, 0.655, 0.0585, 4, ['0', '50', '100 feet']);
  },
  'nakagin-capsule-tower': (p) => {
    const c = p.c;
    // A wide road sweeps past one side. Unnamed: no good source for which.
    const road = (d: number): [number, number][] => Array.from({ length: 40 }, (_, i) => { const t = i / 39; return [-1.02 + 0.34 * Math.sin(t * 1.9) + d, -0.72 + t * 1.44]; });
    p.flat([...road(0), ...road(0.17).reverse()], 0.6); p.line(road(0), 0.0026); p.line(road(0.17), 0.0026); p.line(road(0.085), 0.0014, false, [0.034, 0.026]);
    for (let i = 3; i < 38; i += 4) { const [x, y] = road(0.085)[i]; p.line(p.rect(x - 0.06, y - 0.007, 0.12, 0.014), 0.0012, true); }
    for (const [x, y, w, h] of [[0.52, -0.68, 0.46, 0.22], [0.52, -0.41, 0.22, 0.36], [0.77, -0.41, 0.21, 0.36], [0.52, 0.12, 0.27, 0.3], [0.82, 0.12, 0.16, 0.3], [-0.42, -0.68, 0.4, 0.12], [0.02, -0.68, 0.4, 0.12], [0.52, 0.52, 0.46, 0.18]] as [number, number, number, number][]) { p.block(x, y, w, h, 0.62); if (p.r() > 0.4) p.hatch(x, y, w, h, 0.014); else p.line(p.rect(x + 0.02, y + 0.02, w - 0.04, h - 0.04), 0.001, true); }
    p.flat(p.rect(-0.3, -0.46, 0.6, 0.91), 0.5); p.line(p.rect(-0.325, -0.485, 0.65, 0.96), 0.0018, true);
    for (let i = 0; i < 9; i++) { c.fillStyle = p.ink; c.fillRect(-0.09 + i * 0.022, 0.51, 0.011, 0.075); }
    p.line([[-0.42, 0.5], [0.49, 0.5]], 0.0012); p.line([[-0.42, 0.6], [1, 0.6]], 0.0012, false, [0.03, 0.02]); p.line([[0.46, -0.7], [0.46, 0.49]], 0.0012);
    for (let i = 0; i < 9; i++) p.tree(0.395 + p.r() * 0.02, -0.43 + i * 0.105, 0.017 + p.r() * 0.007); for (let i = 0; i < 5; i++) p.tree(0.2 + i * 0.07, 0.545, 0.016 + p.r() * 0.006);
    p.text('Ginza 8-chome', 0.535, 0.085, 0.05, { font: DISPLAY, weight: 400 }); p.scale(0.535, 0.482, 0.075, 4, ['0', '5', '10 metres']);
  },
};

/** The outer face of a card: the year the building opened, as large as the card allows. Its back carries the other year. */
export function yearFace(c: Ctx, year: string, name: string, note: string, ink: string, tint: string, mirrored: boolean, small: string, shape: [number, number][][], gone: boolean) {
  const p = new Press(c, ink, tint, 5, [0.006, -0.004]);
  c.save(); if (mirrored) c.scale(-1, 1);
  c.font = `400 100px ${DISPLAY}`;
  const k = (W - 0.13) / c.measureText(year).width, y = -H + 0.075 + 74 * k;
  c.save(); c.translate(0.058 + p.slip[0], y + p.slip[1]); c.scale(k, k); c.globalCompositeOperation = 'multiply'; c.fillStyle = tint; c.fillText(year, 0, 0); c.restore();
  c.save(); c.translate(0.058, y); c.scale(k, k); c.fillStyle = ink; c.fillText(year, 0, 0); c.restore();
  p.text(name, 0.066, y + 0.09, 0.066, { weight: 700, color: small }); p.text(note, 0.066, y + 0.155, 0.05, { weight: 600, color: small });
  // Below it, the building: solid while it was there, and afterwards only the line to cut round.
  c.save(); c.translate(0.5, H - 0.08); c.scale(0.4, -0.4); c.lineWidth = 0.011; c.strokeStyle = small; c.fillStyle = tint;
  for (const q of shape) { c.beginPath(); q.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); if (gone) { c.setLineDash([0.036, 0.026]); c.stroke(); } else { c.globalCompositeOperation = 'multiply'; c.fill(); } }
  c.restore();
  p.line([[0.066, H - 0.08], [0.93, H - 0.08]], 0.0022); p.text('Gutterfold', 0.066, H - 0.036, 0.026, { font: DISPLAY, weight: 400 });
  c.restore();
}
