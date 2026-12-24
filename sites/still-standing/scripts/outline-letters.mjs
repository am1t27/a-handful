// Flattens the glyphs the cover needs into polylines (em units, y up). Run once: npm run letters
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const req = createRequire(import.meta.url);
const file = path.join(path.dirname(req.resolve('@fontsource/dela-gothic-one/package.json')), 'files/dela-gothic-one-latin-400-normal.woff');
const b = readFileSync(file);
const font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const out = {};
for (const ch of 'STILANDG') {
  const g = font.charToGlyph(ch), em = font.unitsPerEm, rings = [];
  let cur = [], x = 0, y = 0;
  const push = (a, c) => { cur.push([+(a / em).toFixed(4), +(-c / em).toFixed(4)]); x = a; y = c; };
  const close = () => {
    if (cur.length < 3) return;
    const a = cur[0], z = cur[cur.length - 1];
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-4) cur.pop();
    rings.push(cur); cur = [];
  };
  for (const c of g.getPath(0, 0, em).commands) {
    if (c.type === 'M') { close(); cur = []; push(c.x, c.y); }
    else if (c.type === 'L') push(c.x, c.y);
    else if (c.type === 'Q') { const x0 = x, y0 = y; for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t; push(u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y); } }
    else if (c.type === 'C') { const x0 = x, y0 = y; for (let i = 1; i <= 7; i++) { const t = i / 7, u = 1 - t; push(u ** 3 * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, u ** 3 * y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y); } }
  }
  close();
  const area = (p) => p.reduce((s, q, i) => { const n = p[(i + 1) % p.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2;
  rings.sort((p, q) => Math.abs(area(q)) - Math.abs(area(p)));
  out[ch] = { w: +(g.advanceWidth / em).toFixed(4), rings };
}
writeFileSync(new URL('../src/letters.json', import.meta.url), JSON.stringify(out));
for (const [k, v] of Object.entries(out)) console.log(k, v.w, v.rings.length, v.rings[0].length, 'y', Math.min(...v.rings[0].map((p) => p[1])), Math.max(...v.rings[0].map((p) => p[1])));

// The template's title, outlined in millimetres and set flush right at x = 0, so the SVG needs no font.
const line = (t, y, size) => font.getPath(t, -font.getAdvanceWidth(t, size), y, size).toPathData(2);
writeFileSync(new URL('../src/template-title.json', import.meta.url), JSON.stringify({ d: line('Nakagin', 0, 9.6) + line('Capsule Tower', 10, 9.6), width: +font.getAdvanceWidth('Capsule Tower', 9.6).toFixed(1) }));
