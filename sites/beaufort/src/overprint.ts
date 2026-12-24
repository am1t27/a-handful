// The controls are printed with the plate, in its own two inks: barbs, the number of the force and the
// words along the top are cut out with a rim of bare paper, so that nothing behind can swallow them.
import { textPath, setLine } from './type';

type C = CanvasRenderingContext2D;
let ratio = 1;
export interface Word { text: string; x: number; y: number; size: number; on: boolean; off: boolean; bold: boolean }
interface Barb { x: number; y: number; z: number; line: Path2D[]; solid: Path2D[] }
const barbs: Barb[] = [];

export function layoutOverprint(r: number, svgs: SVGElement[]) {
  ratio = r;
  barbs.length = 0;
  for (const s of svgs) {
    const b = s.getBoundingClientRect(), z = b.width / 46, line: Path2D[] = [], solid: Path2D[] = [];
    for (const e of s.children) {
      const p = e.tagName === 'path' ? new Path2D(e.getAttribute('d')!) : new Path2D();
      if (e.tagName === 'circle') p.arc(Number(e.getAttribute('cx')), Number(e.getAttribute('cy')), Number(e.getAttribute('r')), 0, 7);
      (e.classList.contains('solid') ? solid : line).push(p);
    }
    barbs.push({ x: b.left, y: b.top, z, line, solid });
  }
}
/** The barbs, cut out of whatever passes behind them. The one you are at is the largest and heaviest. */
/** `only` prints a single barb, which is all that a phone has room for. */
export function printBarbs(c: C, scale: Float32Array, field: string, ink: string, only = -1) {
  c.save(); c.lineJoin = c.lineCap = 'round';
  for (const rim of [true, false]) {
    c.strokeStyle = rim ? field : ink; c.fillStyle = ink;
    for (let i = 0; i < barbs.length; i++) {
      if (only >= 0 && i !== only) continue;
      const b = barbs[i], s = b.z * scale[i], on = Math.max(0, scale[i] - 0.88) / 0.32, w = 1.8 + 0.6 * on;
      c.setTransform(s * ratio, 0, 0, s * ratio, (b.x + 41 * b.z - 41 * s) * ratio, (b.y + 16 * b.z - 16 * s) * ratio);
      c.lineWidth = (rim ? w + 6 : w) / s;
      for (const p of b.line) c.stroke(p);
      for (const p of b.solid) { c.stroke(p); if (!rim) c.fill(p); }
    }
  }
  c.restore();
}
/** The force you are at, as a plain number beside its barb. */
export function printForce(c: C, n: number, scale: number, field: string, ink: string, above = false) {
  const b = barbs[n]; if (!b) return;
  const p = textPath(String(n), 600, 74), size = b.z * 25, x = above ? b.x + 41 * b.z - size * (n > 9 ? 1.05 : 0.6) : b.x + 41 * b.z - (n ? 41 : 13) * b.z * scale - size * (n > 9 ? 1.25 : 0.8), y = above ? b.y + 2 * b.z : b.y + 16 * b.z + size * 0.35;
  c.save(); c.setTransform(size * ratio, 0, 0, size * ratio, x * ratio, y * ratio);
  c.lineJoin = 'round'; c.lineWidth = 0.42; c.strokeStyle = field; c.stroke(p); c.fillStyle = ink; c.fill(p); c.restore();
}
export function printWords(c: C, words: Word[], field: string, ink: string) {
  c.save(); c.lineJoin = 'round'; c.strokeStyle = field; c.fillStyle = ink;
  for (const w of words) {
    if (w.off) continue;
    const g = w.bold ? 680 : 560, p = textPath(w.text, g, 82), z = w.size * ratio;
    c.setTransform(z, 0, 0, z, w.x * ratio, w.y * ratio); c.lineWidth = 9 / w.size;
    c.stroke(p); c.fill(p);
    if (w.on) { const n = setLine(w.text, g, 82).width; c.strokeRect(0, 0.3, n, 0.15); c.fillRect(0, 0.3, n, 0.15); }
  }
  c.restore();
}
