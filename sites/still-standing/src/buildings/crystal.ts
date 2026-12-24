// The Crystal Palace. A transept roofed by one bent sheet of glazing that bows as its feet close up,
// arched ribs that zigzag flat, and three tiers of nave on gusseted ends, all backed with vellum.
import { arch, Kit, rect, vault, type P2, type Sheet, type Side } from '../fold.ts';
import { art, flipX, hlines, steps, vlines } from './common.ts';

export function crystal(stock = '#dcebf3', ink = '#1d2f9e', vellum = '#b4d6ff') {
  const k = new Kit('The Crystal Palace', stock);
  const BAY = 0.036, BAR = 0.0052, FINE = 0.0026, a = 0.17, h = 0.335;
  const line = 'rgba(29,47,158,.6)', pale = 'rgba(29,47,158,.35)';

  /** Glazed wall: in every bay two tall lights with round heads, and a row of small panes above. */
  const glazed = (x0: number, x1: number, y0: number, y1: number, small = true): Sheet => {
    const n = Math.round((x1 - x0) / BAY), p = (x1 - x0) / n, holes: P2[][] = [], top = small ? y1 - 0.022 : y1 - 0.007;
    for (let i = 0; i < n; i++) {
      const x = x0 + p * i, w = (p - BAR - FINE) / 2, r = w / 2;
      for (const c of [x + BAR / 2 + r, x + BAR / 2 + w + FINE + r]) holes.push(arch(c, y0 + 0.011, top - r - 0.003, r, 7));
      if (small) for (let j = 0; j < 3; j++) { const q = (p - BAR - FINE * 2) / 3, s = x + BAR / 2 + j * (q + FINE); holes.push(rect(s, y1 - 0.018, s + q, y1 - 0.007)); }
    }
    return { outer: rect(x0, y0, x1, y1), holes };
  };
  const wallArt = (key: string, y0: number, y1: number) => art(key, 1200, (c, b) => { hlines(c, b[0], b[2], [y0 + 0.006, y1 - 0.0035], 0.0011, line); vlines(c, y0 + 0.01, y1 - 0.02, steps(b[0], b[2], (b[2] - b[0]) / Math.round((b[2] - b[0]) / BAY)), 0.0009, line); });

  // The nave, three tiers, on both pages.
  const tiers: [number, number, number, number][] = [[0.0, 0.098, 0.9, 0.36], [0.098, 0.186, 0.805, 0.262], [0.186, 0.268, 0.71, 0.165]];
  tiers.forEach(([y0, y1, x, z], t) => {
    const n = tiers[t + 1];
    for (const side of [1, -1] as Side[]) {
      const face = glazed(a, x, y0, y1), end = glazed(-z, z, y0, y1);
      const put = (s: Sheet) => (side > 0 ? s : flipX(s));
      for (const e of [1, -1] as Side[]) {
        k.end(side, x, y1, e * z, -e as Side, put(face), { name: `tier ${t + 1} front`, art: wallArt('tier' + t + side, y0, y1), thickness: 0.0045 });
        k.end(side, x, y1, e * (z - 0.006), -e as Side, put({ outer: rect(a, y0, x, y1 - 0.002), holes: [] }), { name: 'glass', stock: vellum, vellum: 1, thickness: 0.0012 });
      }
      k.wall(side, x, end, { name: `tier ${t + 1} end`, art: wallArt('tierend' + t, y0, y1), thickness: 0.0045 });
      k.wall(side, x - 0.006, rect(-z, y0, z, y1 - 0.002), { name: 'glass', stock: vellum, vellum: 1, thickness: 0.0012 });
      // Ridge and furrow roofs: ribs cut out between, vellum underneath. Only the part that shows.
      const zi = n ? n[3] : 0, xi = n ? n[2] : a, holes: P2[][] = [], cell = BAY / 2;
      const strip = (sx0: number, sx1: number, sz0: number, sz1: number) => { const m = Math.round((sx1 - sx0) / cell), p = (sx1 - sx0) / m; for (let i = 0; i < m; i++) holes.push(rect(sx0 + p * i + 0.0016, sz0 + 0.006, sx0 + p * (i + 1) - 0.0016, sz1 - 0.006)); };
      if (n) { strip(a + 0.004, x - 0.006, zi, z); strip(a + 0.004, x - 0.006, -z, -zi); const m = 9, p = (2 * zi) / m; for (let i = 0; i < m; i++) holes.push(rect(xi + 0.006, -zi + p * i + 0.0016, x - 0.006, -zi + p * (i + 1) - 0.0016)); }
      else { strip(a + 0.004, x - 0.006, 0, z); strip(a + 0.004, x - 0.006, -z, 0); }
      const roof: Sheet = { outer: rect(a, -z, x, z), holes };
      k.level(side, y1, put(roof), { name: `roof ${t + 1}`, thickness: 0.004, art: art('roof' + t + side, 700, (c, b) => { hlines(c, b[0], b[2], [-z + 0.003, z - 0.003], 0.0009, line); }) });
      k.level(side, y1 - 0.004, put({ outer: rect(a, -z + 0.003, x - 0.003, z - 0.003), holes: [] }), { name: 'glass', stock: vellum, vellum: 1, thickness: 0.0012 });
    }
  });

  // The transept: tall side walls, the bent vault, and arched fronts creased on the gutter.
  const Z = 0.46, S = Math.PI * a, N = 22, l = S / N;
  for (const side of [1, -1] as Side[]) {
    const w = glazed(-Z, Z, 0.268, h, false), low: Sheet = { outer: [], holes: tiers.flatMap(([y0, y1, , z]) => glazed(z + 0.008, Z, y0, y1).holes) };
    k.wall(side, a, { outer: rect(-Z, 0, Z, h), holes: [...w.holes, ...low.holes, ...low.holes.map((q) => q.map(([x, y]) => [-x, y] as P2))] }, { name: 'transept wall' });
    k.wall(side, a - 0.006, rect(-Z, 0, Z, h), { name: 'glass', stock: vellum, vellum: 1, thickness: 0.0012 });
  }
  const rigs = vault(a, h, S, N), cells = Math.round((2 * Z) / BAY), q = (2 * Z) / cells;
  const strip: Sheet = { outer: rect(-Z, 0, Z, l), holes: Array.from({ length: cells * 2 }, (_, i) => rect(-Z + (q / 2) * i + (i % 2 ? FINE / 2 : BAR / 2), 0.0013, -Z + (q / 2) * (i + 1) - (i % 2 ? BAR / 2 : FINE / 2), l - 0.0013)), creases: [[0, 1, 0], [0, 1, -l]] };
  let last = null as ReturnType<Kit['add']> | null;
  rigs.forEach((rig, i) => {
    const p = k.add('vault', strip, rig, { thickness: 0.004 });
    if (last) k.seam('vault strips', last, [0, l], p, [0, 0]);
    last = p;
    k.add('vault glass', { outer: rect(-Z + 0.002, 0, Z - 0.002, l), holes: [], creases: strip.creases }, rig, { stock: vellum, vellum: 1, thickness: 0.0012, lift: -0.005 });
  });

  // The great arched front: a fan over three storeys of glazing.
  const round = (r: number, y: number, n = 40): P2[] => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((i / n) * Math.PI), y + r * Math.sin((i / n) * Math.PI)] as P2);
  const front: P2[][] = [];
  for (const [r0, r1, spokes] of [[0.022, 0.058, 6], [0.062, 0.102, 12], [0.106, 0.156, 24]] as [number, number, number][]) for (let i = 0; i < spokes; i++) {
    const g = 0.0022, A = (i / spokes) * Math.PI, B = ((i + 1) / spokes) * Math.PI, m = 4, o: P2[] = [];
    for (let j = 0; j <= m; j++) { const t0 = A + g / r1, t1 = B - g / r1, t = t0 + ((t1 - t0) * j) / m; o.push([r1 * Math.cos(t), h + 0.003 + r1 * Math.sin(t)]); }
    for (let j = m; j >= 0; j--) { const t0 = A + g / r0, t1 = B - g / r0, t = t0 + ((t1 - t0) * j) / m; o.push([r0 * Math.cos(t), h + 0.003 + r0 * Math.sin(t)]); }
    front.push(o);
  }
  const rows: Sheet[] = [glazed(-a + 0.008, a - 0.008, 0.232, h - 0.006), glazed(-a + 0.008, a - 0.008, 0.128, 0.226)];
  front.push(...rows.flatMap((s) => s.holes));
  for (let i = 0; i < 9; i++) if (i !== 4) { const x = -a + 0.02 + ((2 * a - 0.04) * (i + 0.5)) / 9; front.push(arch(x, 0.012, 0.085, 0.0125, 8)); }
  front.push(arch(0, 0.0045, 0.082, 0.0145, 10));
  const facade: Sheet = { outer: [[-a, 0], [a, 0], ...round(a, h)], holes: front };
  const trim = art('facade', 1300, (c) => {
    c.strokeStyle = line; c.lineWidth = 0.0013; for (const r of [0.0195, 0.06, 0.104, 0.161]) { c.beginPath(); c.arc(0, h + 0.003, r, 0, Math.PI); c.stroke(); }
    c.lineWidth = 0.0008; c.strokeStyle = pale; c.beginPath(); c.arc(0, h, 0.166, 0, Math.PI); c.stroke();
    hlines(c, -a, a, [0.006, 0.11, 0.115, 0.123, 0.2285, h - 0.002], 0.0011, line);
    c.fillStyle = ink; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(-a + 0.009 + (i * (2 * a - 0.018)) / 29, 0.119, 0.0017, 0, 7); c.fill(); }
  });
  for (const e of [1, -1] as Side[]) {
    k.cap(a, e * Z, e, facade, { name: 'arched front', art: trim, artSide: e, thickness: 0.006 });
    k.cap(a, e * (Z - 0.008), e, { outer: [[-a + 0.004, 0.11], [a - 0.004, 0.11], ...round(a - 0.004, h)], holes: [] }, { name: 'front glass', stock: vellum, vellum: 1, thickness: 0.0012 });
  }
  // Ribs down the length of the vault.
  const rib = (r: number, w: number): P2[] => [[r, h - 0.05], ...round(r, h, 28), [-r, h - 0.05], [-r + w, h - 0.05], ...round(r - w, h, 28).reverse(), [r - w, h - 0.05]];
  for (const z of [0.29, 0.145, 0, -0.145, -0.29]) k.cap(a, z, 1, rib(a - 0.009, 0.014), { name: 'rib', thickness: 0.004 });
  return k.done();
}
