// Proves the paper: every sheet rigid, every crease joined at every angle, everything flat when shut,
// inside the page outline, and never through a page. Run: npm run check:folds
import { HALF_PI, PAGE_H, PAGE_W, type Building } from '../src/fold.ts';
import { ALL } from '../src/buildings/index.ts';

const m = new Float32Array(32), STEPS = 90;
let bad = 0;
const at = (o: number, x: number, y: number) => [m[o] * x + m[o + 4] * y + m[o + 12], m[o + 1] * x + m[o + 5] * y + m[o + 13], m[o + 2] * x + m[o + 6] * y + m[o + 14]];

function check(b: Building) {
  const worst = { shut: 0, bend: 0, seam: 0, page: 0, jump: 0 }, who: Record<string, string> = {}, box = [0, 0, 0];
  const note = (k: keyof typeof worst, v: number, n: string) => { if (v > worst[k]) { worst[k] = v; who[k] = n; } };
  for (let s = 0; s <= STEPS; s++) {
    const phi = (s / STEPS) * HALF_PI, cot = phi > 0.01 ? Math.cos(phi) / Math.sin(phi) : 0;
    for (const p of b.panels) {
      p.rig(phi, m, 0);
      const d = (i: number, j: number) => m[i] * m[j] + m[i + 1] * m[j + 1] + m[i + 2] * m[j + 2];
      note('bend', Math.max(Math.abs(d(0, 0) - 1), Math.abs(d(4, 4) - 1), Math.abs(d(8, 8) - 1), Math.abs(d(0, 4))), p.name);
      p.rig(Math.min(HALF_PI, phi + 0.002), m, 16);
      for (const [x, y] of p.sheet.outer) {
        const q = at(0, x, y), r = at(16, x, y);
        if (!q.every(Number.isFinite)) { note('bend', 99, p.name + ' NaN'); continue; }
        note('jump', Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]), p.name);
        if (s === 0) { note('shut', Math.abs(q[0]), p.name); box[0] = Math.max(box[0], q[1]); box[1] = Math.max(box[1], q[2]); box[2] = Math.min(box[2], q[2]); }
        if (phi > 0.01) note('page', Math.abs(q[0]) * cot - q[1], p.name);
      }
    }
    for (const e of b.seams) {
      e.a.rig(phi, m, 0); e.b.rig(phi, m, 16);
      const q = at(0, ...e.pa), r = at(16, ...e.pb);
      note('seam', Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]), e.name);
    }
  }
  const fits = box[0] <= PAGE_W && box[1] <= PAGE_H / 2 && box[2] >= -PAGE_H / 2;
  const ok = worst.shut < 2e-3 && worst.bend < 1e-5 && worst.seam < 1e-3 && worst.page < 4e-3 && worst.jump < 0.06 && fits;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${b.name}: ${b.panels.length} sheets, ${b.seams.length} seams; shut box ${box[0].toFixed(3)} of ${PAGE_W} deep, z ${box[2].toFixed(3)} to ${box[1].toFixed(3)} of ±${PAGE_H / 2}`);
  for (const k of Object.keys(worst) as (keyof typeof worst)[]) console.log(`       ${k.padEnd(5)} ${worst[k].toExponential(1)}  ${who[k] ?? ''}`);
}
for (const make of ALL) if (make) check(make());
process.exit(bad ? 1 : 0);
