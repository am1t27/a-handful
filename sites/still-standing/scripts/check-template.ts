// Would the printed sheet really fold? Run: npm run check:template
import { build, floppy, PAPERS, sheetPanels, type Paper } from '../src/template.ts';
let bad = 0;
for (const paper of ['a4', 'letter'] as Paper[]) {
  const t = build(paper), loose = floppy(t), P = PAPERS[paper], fail: string[] = [];
  const area = t.panels.reduce((a, p) => a + (p.x1 - p.x0) * (p.v1 - p.v0), 0);
  if (Math.abs(area - P.w * P.h) > 1e-3) fail.push(`faces cover ${area}, sheet is ${P.w * P.h}`);
  for (const c of t.columns) for (let i = 1; i < c.steps.length; i++) if (Math.abs(c.steps[i].v0 - c.steps[i - 1].v1) > 1e-6 || c.steps[i].v1 < c.steps[i].v0 - 1e-6) fail.push('a strip is broken at x ' + c.x0);
  if (loose.length) fail.push('loose faces: ' + loose.join('; '));
  // Fold it: every crease must stay joined and, shut, everything must lie inside the closed sheet.
  let fold = 0; const ps = sheetPanels(t, () => fold, 1, { stock: '#fff', thickness: 0.2 }), m = new Float32Array(32); let gap = 0, over = 0, cutGap = Infinity;
  const pt = (o: number, x: number, y: number) => [0, 1, 2].map((k) => m[o + k] * x + m[o + 4 + k] * y + m[o + 12 + k]);
  for (fold = 0; fold <= 2.0001; fold += 0.05) {
    let q = 0;
    for (const c of t.columns) { for (let j = 0; j < c.steps.length; j++, q++) { ps[q].rig(0, m, 0); if (j) { ps[q - 1].rig(0, m, 16); const a = pt(0, c.x0, c.steps[j].v0), b = pt(16, c.x0, c.steps[j].v0); gap = Math.max(gap, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
      if (fold > 1.99) for (const v of [c.steps[j].v0, c.steps[j].v1]) { const a = pt(0, c.x0, v); over = Math.max(over, a[2] - P.h / 2, Math.abs(a[1])); } } }
  }
  if (gap > 1e-3) fail.push('crease opens by ' + gap); if (over > 0.02) fail.push('sticks out when shut by ' + over);
  void cutGap;
  console.log(`${fail.length ? 'FAIL' : 'ok  '} ${P.name}: ${t.panels.length} faces, ${t.cuts.length} cuts, ${t.mountain.length} mountain and ${t.valley.length} valley folds, ${t.windows.length} capsules, no loose faces: ${!loose.length}`);
  fail.forEach((s) => console.log('     ' + s)); bad += fail.length;
}
process.exit(bad ? 1 : 0);
