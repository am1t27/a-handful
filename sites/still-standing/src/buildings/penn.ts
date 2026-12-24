// Pennsylvania Station. Stage flats: sheets standing parallel to the gutter one behind another, from the
// colonnade on Seventh Avenue to the train shed, with a pitched roof that lifts its ridge over the gutter.
import { arch, circle, Kit, pitch, rect, type P2, type Sheet, type Side } from '../fold.ts';
import { arcade, art, hlines, linePoly, lunette, steps, strokeRect, vlines, type Ctx } from './common.ts';

export function penn(stock = '#f3d2c6', ink = '#6d1233', deep = '#c98a80', steel = '#8c2a49') {
  const k = new Kit('Pennsylvania Station', stock);
  const line = 'rgba(109,18,51,.6)', faint = 'rgba(109,18,51,.28)';
  const L = 0.47, HB = 0.162, COL = 0.1;

  /** Doric columns cut from one sheet: the gaps are the holes, with a slight taper. */
  const columns = (x0: number, x1: number, n: number, w: number, y0: number, y1: number): P2[][] => {
    const p = (x1 - x0) / n;
    return Array.from({ length: n }, (_, i) => { const a = x0 + p * i + w / 2, b = x0 + p * (i + 1) - w / 2; return [[a, y0], [b, y0], [b, y0 + 0.02], [b + 0.0022, y1 - 0.006], [b - 0.002, y1 - 0.002], [b - 0.002, y1], [a + 0.002, y1], [a + 0.002, y1 - 0.002], [a - 0.0022, y1 - 0.006], [a, y0 + 0.02]] as P2[]; });
  };
  const stone = (c: Ctx, x0: number, x1: number, top: number) => {
    hlines(c, x0, x1, [COL + 0.014, COL + 0.022, COL + 0.025, top - 0.005], 0.0011, line); hlines(c, x0, x1, [0.004, 0.008], 0.0008, line);
    c.fillStyle = ink; for (const x of steps(x0 + 0.006, x1 - 0.006, 0.0094)) c.fillRect(x, COL + 0.0155, 0.0032, 0.005);
  };
  const flutes = (c: Ctx, x0: number, x1: number, n: number) => { const p = (x1 - x0) / n; for (let i = 0; i <= n; i++) vlines(c, 0.014, COL + 0.004, [-0.0042, -0.0014, 0.0014, 0.0042].map((d) => x0 + p * i + d), 0.0006, line); };

  // Right page: the avenue front.
  const wing = 0.33, pw = 0.118;
  const main: P2[][] = [...columns(-wing, -pw - 0.012, 8, 0.0135, 0.011, COL + 0.006), ...columns(pw + 0.012, wing, 8, 0.0135, 0.011, COL + 0.006)];
  for (const s of [1, -1]) { main.push(arch(s * 0.4, 0.011, 0.075, 0.026, 12)); }
  k.wall(1, 0.79, { outer: rect(-L, 0, L, HB), holes: main }, { name: 'colonnade', thickness: 0.007, art: art('avenue', 1300, (c) => { stone(c, -L, L, HB); flutes(c, -wing, -pw - 0.012, 8); flutes(c, pw + 0.012, wing, 8); for (const s of [1, -1]) { c.strokeStyle = line; c.lineWidth = 0.001; c.beginPath(); c.arc(s * 0.4, 0.075, 0.031, 0, Math.PI); c.stroke(); strokeRect(c, s * 0.4 - 0.055, 0.012, s * 0.4 + 0.055, COL + 0.008, 0.0008, line); } }) });
  const windows = art('avenueback', 900, (c) => { c.fillStyle = 'rgba(109,18,51,.55)'; for (const x of steps(-0.44, 0.43, 0.0256)) { c.fillRect(x - 0.006, 0.014, 0.012, 0.04); c.fillRect(x - 0.006, 0.066, 0.012, 0.02); } hlines(c, -L, L, steps(0.01, 0.15, 0.012), 0.0006, faint); });
  k.wall(1, 0.752, rect(-L + 0.004, 0, L - 0.004, HB - 0.006), { name: 'front wall', stock: deep, art: windows });
  // The centre bay stands forward, with its clock and its eagles.
  const attic = 0.146, eagle = (x: number): P2[] => ([[0.012, 0], [0.009, 0.008], [0.017, 0.0125], [0.006, 0.0115], [0.0015, 0.016], [-0.003, 0.0115], [-0.0145, 0.0125], [-0.008, 0.008], [-0.011, 0]] as P2[]).map(([a, b]) => [x + a, attic + b]);
  const crown: P2[] = [[-pw, 0], [pw, 0], [pw, attic - 0.012], [pw - 0.012, attic - 0.012], [pw - 0.012, attic], ...eagle(0.088), ...eagle(0.052), [0.03, attic], [0.03, attic + 0.01], [-0.03, attic + 0.01], [-0.03, attic], ...eagle(-0.052), ...eagle(-0.088), [-pw + 0.012, attic], [-pw + 0.012, attic - 0.012], [-pw, attic - 0.012]];
  k.wall(1, 0.838, { outer: crown, holes: [...columns(-pw + 0.016, pw - 0.016, 6, 0.0155, 0.009, COL + 0.004), circle(0, attic - 0.0095, 0.0095, 18)] }, { name: 'portico', thickness: 0.007, art: art('portico', 1500, (c) => { stone(c, -pw, pw, attic); flutes(c, -pw + 0.016, pw - 0.016, 6); c.strokeStyle = ink; c.lineWidth = 0.0013; c.beginPath(); c.arc(0, attic - 0.0095, 0.0118, 0, 7); c.stroke(); }) });
  k.wall(1, 0.832, rect(-0.013, attic - 0.022, 0.013, attic + 0.004), { name: 'clock', stock: '#fff1df', thickness: 0.002, art: art('clock', 2200, (c) => { c.strokeStyle = ink; c.lineWidth = 0.0009; for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.283; c.beginPath(); c.moveTo(Math.cos(q) * 0.0072, attic - 0.0095 + Math.sin(q) * 0.0072); c.lineTo(Math.cos(q) * 0.0086, attic - 0.0095 + Math.sin(q) * 0.0086); c.stroke(); } c.lineWidth = 0.0012; c.beginPath(); c.moveTo(0, attic - 0.0095); c.lineTo(0.0042, attic - 0.007); c.moveTo(0, attic - 0.0095); c.lineTo(-0.001, attic - 0.0025); c.stroke(); }) });
  k.level(1, attic - 0.014, rect(0.752, -pw, 0.838, pw), { name: 'portico roof', thickness: 0.004 });

  // The block behind it, two terraces with light wells, and its two street fronts.
  const well = (x0: number, z0: number, x1: number, z1: number) => rect(x0, z0, x1, z1);
  const seams = (key: string) => art(key, 700, (c, b) => { hlines(c, b[0], b[2], steps(b[1] + 0.02, b[3], 0.03), 0.0007, faint); vlines(c, b[1], b[3], steps(b[0] + 0.03, b[2], 0.06), 0.0007, faint); strokeRect(c, b[0] + 0.006, b[1] + 0.006, b[2] - 0.006, b[3] - 0.006, 0.0011, line); });
  k.level(1, HB, { outer: [[0, -L], [0.79, -L], [0.79, L], [0, L], [0, 0.345], [0.17, 0.345], [0.17, -0.345], [0, -0.345]], holes: [well(0.63, -0.4, 0.73, -0.16), well(0.63, -0.12, 0.73, 0.12), well(0.63, 0.16, 0.73, 0.4)] }, { name: 'terrace', art: seams('t1') });
  k.wall(1, 0.59, { outer: rect(-0.42, HB, 0.42, 0.212), holes: Array.from({ length: 24 }, (_, i) => rect(-0.4 + i * 0.0335 + 0.005, HB + 0.012, -0.4 + i * 0.0335 + 0.027, HB + 0.036)) }, { name: 'clerestory', thickness: 0.005 });
  k.level(1, 0.212, { outer: rect(0.17, -0.42, 0.59, 0.42), holes: [well(0.25, -0.36, 0.38, -0.14), well(0.25, -0.1, 0.38, 0.1), well(0.25, 0.14, 0.38, 0.36), well(0.43, -0.36, 0.54, 0.36)] }, { name: 'upper terrace', art: seams('t2') });
  for (const e of [1, -1] as Side[]) {
    const s: Sheet = { outer: rect(0, 0, 0.79, HB), holes: [...columns(0.09, 0.7, 14, 0.0135, 0.011, COL + 0.006), arch(0.045, 0.011, 0.075, 0.024, 12), arch(0.745, 0.011, 0.075, 0.02, 12)] };
    k.end(1, 0.79, HB, e * L, -e as Side, s, { name: 'street front', thickness: 0.006, art: art('street', 1100, (c) => { stone(c, 0, 0.79, HB); flutes(c, 0.09, 0.7, 14); }) });
    k.end(1, 0.752, HB - 0.006, e * (L - 0.03), -e as Side, rect(0, 0, 0.752, HB - 0.006), { name: 'street wall', stock: deep });
    k.end(1, 0.59, 0.212, e * 0.42, -e as Side, rect(0.17, HB, 0.59, 0.212), { name: 'clerestory end' });
  }

  // The block carries on under the waiting room and a little way on to the left page.
  k.level(-1, HB, [[0, L], [-0.236, L], [-0.236, -L], [0, -L], [0, -0.345], [-0.17, -0.345], [-0.17, 0.345], [0, 0.345]], { name: 'terrace', art: seams('t3') });
  k.wall(-1, 0.236, { outer: rect(-L, 0, L, HB), holes: arcade(-0.45, 0.075, 12, 0.008, 0.085, 0.026, 10) }, { name: 'concourse wall', thickness: 0.006, art: art('conc', 900, (c) => { hlines(c, -L, L, [HB - 0.006, HB - 0.02, HB - 0.024], 0.0011, line); }) });
  k.wall(-1, 0.2, rect(-L + 0.03, 0, L - 0.03, HB - 0.006), { name: 'concourse lining', stock: deep });
  for (const e of [1, -1] as Side[]) {
    k.end(-1, 0.236, HB, e * L, -e as Side, { outer: rect(-0.236, 0, 0, HB), holes: [...columns(-0.2, -0.02, 4, 0.0135, 0.011, COL + 0.006)] }, { name: 'street front', thickness: 0.006, art: art('streetleft', 1100, (c) => { stone(c, -0.236, 0, HB); flutes(c, -0.2, -0.02, 4); }) });
    k.end(-1, 0.2, HB - 0.006, e * (L - 0.03), -e as Side, rect(-0.2, 0, 0, HB - 0.006), { name: 'street wall', stock: deep });
  }

  // The waiting room: walls with three half-round windows a side, gables with one each, coffered arches inside.
  const a = 0.17, H = 0.42, Lz = 0.345, arm = 0.186, R = 0.1;
  const lights: P2[][] = [], mould = (c: Ctx, x: number, y: number, r: number) => { c.strokeStyle = line; c.lineWidth = 0.0013; for (const d of [0.006, 0.011]) { c.beginPath(); c.moveTo(x - r - d, y); c.arc(x, y, r + d, Math.PI, 0, true); c.stroke(); } };
  for (const z of [-0.222, 0, 0.222]) lights.push(...lunette(z, 0.288, R, 0.0095, [-0.036, 0.036], 0.036));
  for (const side of [1, -1] as Side[]) {
    k.wall(side, a, { outer: rect(-Lz, 0, Lz, H), holes: lights }, { name: 'waiting room wall', thickness: 0.007, art: art('hall', 1000, (c) => { for (const z of [-0.222, 0, 0.222]) { mould(c, z, 0.288, R); vlines(c, 0.215, H - 0.012, [z - 0.111, z - 0.104, z + 0.104, z + 0.111], 0.0009, line); } hlines(c, -Lz, Lz, [H - 0.012, H - 0.006, 0.28, 0.274], 0.0011, line); hlines(c, -Lz, Lz, steps(0.22, 0.27, 0.0125), 0.0006, faint); }) });
    k.wall(side, a - 0.008, rect(-Lz + 0.01, 0.27, Lz - 0.01, H - 0.01), { name: 'glass', stock: '#ffe9d2', vellum: 1, thickness: 0.0012, artSide: 0, art: art('hallglass', 700, (c, b) => { vlines(c, b[1], b[3], steps(b[0], b[2], 0.0115), 0.0009, 'rgba(109,18,51,.5)'); hlines(c, b[0], b[2], steps(b[1], b[3], 0.0155), 0.0009, 'rgba(109,18,51,.5)'); }) });
    const r = k.add('roof', { outer: rect(-Lz - 0.014, -0.012, Lz + 0.014, arm), holes: [], creases: [[0, 1, -arm]] }, pitch(side, a, H, arm), { artSide: side > 0 ? 1 : -1, stock: deep, art: art('tiles', 900, (c, b) => { vlines(c, b[1], b[3], steps(b[0] + 0.01, b[2], 0.0172), 0.0009, 'rgba(109,18,51,.5)'); hlines(c, b[0], b[2], [0.0, 0.004, arm - 0.006], 0.001, line); }) });
    (k as unknown as { ridge?: typeof r }).ridge ? k.seam('ridge', (k as unknown as { ridge: typeof r }).ridge, [0, arm], r, [0, arm]) : ((k as unknown as { ridge?: typeof r }).ridge = r);
  }
  const rise = Math.sqrt(arm * arm - a * a), gable: P2[] = [[-a, HB + 0.002], [a, HB + 0.002], [a, H], [0, H + rise - 0.004], [-a, H]];
  for (const e of [1, -1] as Side[]) {
    k.cap(a, e * Lz, e, { outer: gable, holes: lunette(0, 0.29, 0.134, 0.011, [-0.047, 0.047], 0.046) }, { name: 'gable', artSide: e, thickness: 0.006, art: art('gable', 1100, (c) => { mould(c, 0, 0.29, 0.134); linePoly(c, [[-a + 0.008, H - 0.002], [0, H + rise - 0.014], [a - 0.008, H - 0.002]], 0.0011, line); hlines(c, -a, a, [0.287, 0.281], 0.0011, line); hlines(c, -a, a, steps(0.172, 0.272, 0.0125), 0.0006, faint); }) });
    k.cap(a, e * (Lz - 0.008), e, { outer: [[-a + 0.006, 0.28], [a - 0.006, 0.28], [a - 0.006, H], [-a + 0.006, H]], holes: [] }, { name: 'glass', stock: '#ffe9d2', vellum: 1, thickness: 0.0012 });
  }
  for (const z of [0.2, 0.111, -0.111, -0.2]) {
    const o: P2[] = [[-a, 0.02], [-a, H - 0.004], [a, H - 0.004], [a, 0.02], [0.142, 0.02], [0.142, 0.26]]; for (let i = 0; i <= 18; i++) { const t = (i / 18) * Math.PI; o.push([0.142 * Math.cos(t), 0.26 + 0.142 * Math.sin(t)]); } o.push([-0.142, 0.02]);
    k.cap(a, z, 1, { outer: o, holes: [] }, { name: 'coffered arch', thickness: 0.004 });
  }

  // Left page: the concourse and the train shed, thin steel arches one behind another over the tracks.
  const bays = 6, pz = (2 * 0.45) / bays;
  const shed = (y0: number, crown: number, w: number): Sheet => {
    const r = pz / 2 - w / 2, sp = crown - r - w, outer: P2[] = [[0.45 + w / 2, 0], [0.45 + w / 2, sp]], holes: P2[][] = [];
    for (let i = bays - 1; i >= 0; i--) { const c = -0.45 + pz * (i + 0.5); for (let j = 1; j < 16; j++) { const t = (j / 16) * Math.PI; outer.push([c + (r + w) * Math.cos(t), sp + (r + w) * Math.sin(t)]); } }
    outer.push([-0.45 - w / 2, sp], [-0.45 - w / 2, 0], [-0.45 + w / 2, 0]);
    // open to the ground between the posts
    const o2: P2[] = outer.slice(0, -1);
    for (let i = 0; i < bays; i++) { const c = -0.45 + pz * (i + 0.5); o2.push([c - r, 0], [c - r, sp]); for (let j = 1; j < 16; j++) { const t = Math.PI - (j / 16) * Math.PI; o2.push([c + r * Math.cos(t), sp + r * Math.sin(t)]); } o2.push([c + r, sp], [c + r, 0]); }
    void y0; return { outer: o2, holes };
  };
  const rows: [number, number][] = [[0.29, 0.25], [0.36, 0.25], [0.43, 0.25], [0.51, 0.195], [0.58, 0.195], [0.65, 0.195], [0.72, 0.195], [0.79, 0.195]];
  for (const [x, crown] of rows) k.wall(-1, x, shed(0, crown, 0.0088), { name: 'train shed', stock: steel, thickness: 0.004 });
  for (const [x0, x1, y] of [[0.29, 0.43, 0.25], [0.51, 0.79, 0.195]]) for (let i = 0; i < bays; i++) {
    const c = -0.45 + pz * (i + 0.5), r = pz / 2 - 0.0044, sp = y - r - 0.0088;
    // Purlins sit flat, parallel to the page, at the crown and part of the way round each vault.
    for (const t of [0.5, 0.28, 0.72]) { const z = c + (r + 0.004) * Math.cos(t * Math.PI), q = sp + (r + 0.004) * Math.sin(t * Math.PI); k.level(-1, q, rect(-x1, z - 0.0035, -x0, z + 0.0035), { name: 'purlin', stock: steel, thickness: 0.003 }); }
    k.level(-1, y - 0.0075, rect(-x1, c - 0.026, -x0, c + 0.026), { name: 'shed glass', stock: '#ffe3d6', vellum: 1, thickness: 0.0012, artSide: 0, art: art('shedglass' + x0 + i, 900, (g, b2) => { vlines(g, b2[1], b2[3], steps(b2[0], b2[2], 0.014), 0.0009, 'rgba(109,18,51,.5)'); }, [-x1, c - 0.026, -x0, c + 0.026]) });
  }
  return k.done();
}
