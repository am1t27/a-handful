// The dish without WebGL: the same veins, inked in layers on a plain 2D canvas.
import { STRIDE as S, TRACE, TUBE } from '../model/explore.ts';
import { clamp, type Lamp } from '../model/util.ts';
import { LINES } from '../content.ts';

const ease = (x: number) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

export function drawFlat(c: CanvasRenderingContext2D, body: Float32Array | null, f: { w: number; h: number; scale: number; pub: number; flat: number; paper: number; flood: number; mapR: number; dry: number; dryBand: [number, number]; lamps: (Lamp & { on: number })[]; signH: number; oats: { x: number; y: number; r: number }[]; disc: [number, number, number] | null }) {
  c.save(); c.scale(f.scale, f.scale); c.clearRect(0, 0, f.w, f.h);
  if (f.disc) { c.beginPath(); c.arc(f.disc[0], f.disc[1], f.disc[2], 0, 7); c.clip(); }
  const g = c.createLinearGradient(0, 0, f.w, f.h); g.addColorStop(0, '#e3e9e8'); g.addColorStop(1, '#d3dbd9');
  c.fillStyle = f.dry > 0.5 ? '#cfccbd' : g; c.fillRect(0, f.signH, f.w, f.h);
  // Pools of equal brightness are filled as one shape, so overlaps do not show.
  for (const on of new Set(f.lamps.map((l) => l.on))) if (on > 0) { c.globalAlpha = on * 0.7; c.fillStyle = '#fbf8ea'; c.beginPath(); for (const l of f.lamps) if (l.on === on) { c.moveTo(l.x + l.r, l.y); c.arc(l.x, l.y, l.r, 0, 7); } c.fill(); }
  c.globalAlpha = f.paper; c.fillStyle = '#fff'; c.fillRect(0, f.signH, f.w, f.h); c.globalAlpha = 1;
  if (f.paper < 1) for (const o of f.oats) { c.fillStyle = '#efe3c6'; c.strokeStyle = '#b79c6a'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(o.x, o.y, o.r, o.r * 0.76, o.x, 0, 7); c.fill(); c.stroke(); }
  if (body) {
    c.lineCap = 'round';
    let dry = f.dry > 0.5; const pass = (dx: number, grow: number, style: string | null, k: number, alpha = 1, prints = false) => {
      // Segments are batched by width so a few thousand veins stay cheap.
      const paths = new Map<string, Path2D>();
      for (let i = 0; i < body.length; i += S) {
        const tube = body[i + 16] === TUBE, a = tube ? ease(f.pub * 1.12 - body[i + 18] * 0.12) : 0, b = tube ? ease(f.pub * 1.12 - body[i + 19] * 0.12) : 0;
        if ((!tube && f.pub > 0.1) || (body[i + 16] === TRACE) !== prints) continue;
        const r = tube ? body[i + 8] * (1 - a) + f.mapR * a : Math.max(body[i + 8], body[i + 12] > 0.93 && body[i + 16] === 1 ? 5 : 0.5);
        const col = style ?? LINES[body[i + 17] % 8]?.color ?? '#000', key = col + '|' + Math.max(0.6, Math.round((r * 2 * k + grow) * 2) / 2);
        let p = paths.get(key); if (!p) paths.set(key, (p = new Path2D()));
        const m = (j: number, t: number) => body[i + j] + (body[i + 4 + j] - body[i + j]) * t;
        p.moveTo(m(0, a) + dx, m(1, a) + dx * 1.2); p.lineTo(m(2, b) + dx, m(3, b) + dx * 1.2);
      }
      c.globalAlpha = alpha; for (const [k2, p] of paths) { const [col, w] = k2.split('|'); c.strokeStyle = col; c.lineWidth = +w; c.stroke(p); } c.globalAlpha = 1;
    };
    if (f.flat < 1) { pass(0, 0, '#c3ccca', 1, 1, true); pass(4, 1, '#5f6b66', 1, 0.2); pass(0, 1.4, dry ? '#6d4a12' : '#a9760a', 1); pass(-0.4, 0, dry ? '#a87423' : '#f6c500', 0.82); pass(-1.2, 0, dry ? '#c08f3c' : '#ffe569', 0.22); }
    if (f.dryBand[1] > f.dryBand[0]) { dry = true; c.save(); c.beginPath(); c.rect(0, f.dryBand[0], f.w, f.dryBand[1] - f.dryBand[0]); c.clip(); c.fillStyle = '#cfccbd'; c.fillRect(0, f.dryBand[0], f.w, f.h); pass(4, 1, '#5f6b66', 1, 0.2); pass(0, 1.4, '#6d4a12', 1); pass(-0.4, 0, '#a87423', 0.82); pass(-1.2, 0, '#c08f3c', 0.22); c.restore(); }
    if (f.flood > 0.5) pass(0, 0, null, 1);
  }
  c.restore();
}
