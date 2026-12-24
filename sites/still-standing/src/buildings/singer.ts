// The Singer Building. A square paper tube on a V-fold: it stands upright on the open spread and lies
// along the diagonal of the shut page, which is the only direction it fits. The dome is four sets of
// petals that lie straight when the tube is flat and curl together as it squares up.
import { arch, circle, HALF_PI, hinge, Kit, level, pleat, rect, tubeCore, tubeFront, vee, wall, type Panel, type P2, type Rig, type Sheet, type Side } from '../fold.ts';
import { art, hlines, steps, strokeRect, vlines, type Ctx } from './common.ts';

export function singer(stock = '#d0573a', ink = '#5a1510', lime = '#f1d3ae', slate = '#5d7f86', copper = '#8fc0a8') {
  const k = new Kit('Singer Building', stock);
  const w = 0.152, z0 = 0.19, F0 = 0.4, F1 = 0.915, brick = 'rgba(90,21,16,.32)', line = 'rgba(90,21,16,.7)';
  const courses = (c: Ctx, x0: number, x1: number, y0: number, y1: number) => { hlines(c, x0, x1, steps(y0, y1, 0.0052), 0.0006, brick); c.strokeStyle = brick; c.lineWidth = 0.0006; c.beginPath(); let odd = 0; for (const y of steps(y0, y1 - 0.004, 0.0052)) { odd ^= 1; for (const x of steps(x0 + (odd ? 0.0055 : 0), x1, 0.011)) { c.moveTo(x, y); c.lineTo(x, y + 0.0052); } } c.stroke(); };
  const quoin = (c: Ctx, x: number, y0: number, y1: number, d: number) => { c.fillStyle = lime; for (const y of steps(y0, y1 - 0.01, 0.016)) { c.fillRect(Math.min(x, x + d * 0.0115), y, 0.0115, 0.0075); c.fillRect(Math.min(x, x + d * 0.0075), y + 0.008, 0.0075, 0.0075); } };

  // One face of the shaft: solid corners, and a tall glazed middle that ends in an arch.
  const pitchY = 0.0232, holes: P2[][] = [], floors = steps(F0 - 0.02, F1 - 0.05, pitchY), mid = w / 2;
  for (const y of floors) {
    for (const x of [0.021, w - 0.021 - 0.0125]) holes.push(rect(x, y, x + 0.0125, y + 0.0145));
    if (y < F1 - 0.1) for (const x of [-0.0285, -0.0092, 0.0101]) holes.push(rect(mid + x, y - 0.001, mid + x + 0.0184, y + 0.0165));
  }
  const ay = floors.filter((y) => y < F1 - 0.1).pop()! + 0.0225;
  for (const x of [-0.0193, 0.0193]) void x;
  holes.push(arch(mid, ay, ay + 0.012, 0.0285, 14));
  const shaftArt = art('shaft', 1500, (c) => {
    courses(c, 0, w, 0, F1);
    quoin(c, 0, 0, F1, 1); quoin(c, w, 0, F1, -1);
    c.fillStyle = lime; for (const x of [mid - 0.0365, mid + 0.031]) c.fillRect(x, 0, 0.0055, ay + 0.012);
    c.strokeStyle = lime; c.lineWidth = 0.0055; c.beginPath(); c.arc(mid, ay + 0.012, 0.03375, 0, Math.PI); c.stroke();
    for (const y of [F1 - 0.022, F1 - 0.011]) { c.fillStyle = lime; c.fillRect(0, y, w, 0.0062); }
    c.fillStyle = 'rgba(90,21,16,.75)'; for (const y of steps(0.02, F0 - 0.03, pitchY)) for (const x of [0.021, mid - 0.0275, mid - 0.0083, mid + 0.0108, w - 0.0335]) c.fillRect(x, y, 0.0125, 0.0145);
    c.strokeStyle = line; c.lineWidth = 0.0008; for (const y of floors) for (const x of [0.021, w - 0.0335]) c.strokeRect(x - 0.0012, y - 0.0012, 0.0149, 0.0169);
    for (const x of steps(0.004, w - 0.004, 0.0085)) { c.fillStyle = ink; c.fillRect(x, F1 - 0.0165, 0.0035, 0.004); }
  });
  const shaft: Sheet = { outer: rect(0, 0, w, F1), holes };

  /** Lengths and lean from vertical (degrees, outwards positive) of the petals, from cornice to lantern. */
  const petals: [number, number][] = [[0.016, 66], [0.012, -58], [0.03, 24], [0.032, 6], [0.034, -14], [0.034, -34], [0.034, -54], [0.03, -70]];
  const curl = (phi: number) => { const t = Math.min(1, Math.max(0, (phi / HALF_PI - 0.3) / 0.7)); return t * t * (3 - 2 * t); };
  const dome = (rig: Rig, out: Side, key: string) => {
    let r = w / 2, prev = 0, at = F1, parent = rig, last: Panel | null = null;
    petals.forEach(([len, lean], i) => {
      const r0 = r, r1 = r + len * Math.sin((lean * Math.PI) / 180), bend = ((lean - prev) * Math.PI) / 180;
      const cx = w / 2, start = at, base = parent, own: Rig = hinge(base, [0, start, 0], (phi) => out * bend * curl(phi));
      const skin = i < 2 ? stock : slate, h2: P2[][] = i === 2 ? [-0.05, -0.025, 0, 0.025, 0.05].map((d) => arch(cx + d, 0.004, 0.0165, 0.0078, 10)) : i === 4 ? [-0.03, 0, 0.03].map((d) => circle(cx + d, 0.014, 0.0062, 14)) : [];
      const p = k.add('petal', { outer: [[cx - r0, 0], [cx + r0, 0], [cx + r1, len], [cx - r1, len]], holes: h2, creases: [[0, 1, 0], [0, 1, -len]] }, own, { artSide: out, stock: skin, thickness: 0.0035, art: art('petal' + i, 1500, (c) => {
        if (i < 2) { c.fillStyle = lime; c.fillRect(-1, 0, 2, len); hlines(c, 0, w, [len * 0.5], 0.0008, line); return; }
        c.strokeStyle = 'rgba(20,40,50,.42)'; c.lineWidth = 0.0007; let odd = i % 2; for (const y of steps(0, len, 0.0056)) { odd ^= 1; for (const x of steps(cx - 0.1 + (odd ? 0.0036 : 0), cx + 0.1, 0.0072)) { c.beginPath(); c.arc(x, y + 0.0056, 0.0036, Math.PI, 0); c.stroke(); } }
        c.strokeStyle = copper; c.lineWidth = 0.0046; c.beginPath(); c.moveTo(cx - r0 + 0.002, 0); c.lineTo(cx - r1 + 0.002, len); c.moveTo(cx + r0 - 0.002, 0); c.lineTo(cx + r1 - 0.002, len); c.stroke();
        for (const q of h2) { let x = 0, y = 0; for (const a of q) { x += a[0] / q.length; y += a[1] / q.length; } c.strokeStyle = copper; c.lineWidth = 0.0032; c.beginPath(); c.arc(x, y, Math.hypot(q[0][0] - x, q[0][1] - y) + 0.0017, 0, 7); c.stroke(); }
      }) });
      if (last) k.seam('petal hinge', last, [cx, at], p, [cx, 0]);
      last = p; parent = own; at = len; prev = lean; r = r1;
    });
    void key;
  };
  const back = ([1, -1] as Side[]).map((s) => { const rig = vee(s, z0, 1, Math.PI / 4, HALF_PI); dome(rig, -s as Side, 'b' + s); return k.add('shaft', shaft, rig, { artSide: -s as Side, art: shaftArt }); });
  const front = ([1, -1] as Side[]).map((s) => { const rig = tubeFront(s, z0, 1, w); dome(rig, -s as Side, 'f' + s); return k.add('shaft', shaft, rig, { artSide: -s as Side, art: shaftArt }); });
  for (const y of [0, F1]) { k.seam('rear corner', back[0], [0, y], back[1], [0, y]); k.seam('front corner', front[0], [w, y], front[1], [w, y]); k.seam('right corner', back[0], [w, y], front[0], [0, y]); k.seam('left corner', back[1], [w, y], front[1], [0, y]); }

  // The lantern and its pole: a profile card on the tube's axis, and two more swinging out from it.
  const B = F1 + 0.147, half: P2[] = [[0, F1 - 0.05], [0.012, F1 - 0.05], [0.012, B - 0.012], [0.031, B - 0.004], [0.031, B + 0.004], [0.024, B + 0.007], [0.024, B + 0.05], [0.029, B + 0.053], [0.027, B + 0.066], [0.019, B + 0.079], [0.0105, B + 0.086], [0.0095, B + 0.1], [0.0045, B + 0.109], [0.0022, B + 0.12], [0.0014, B + 0.2], [0, B + 0.2]];
  const lit = arch(0.0135, B + 0.012, B + 0.037, 0.0068, 8);
  const lant = art('lantern', 1500, (c) => { hlines(c, -0.04, 0.04, [B + 0.005, B + 0.05, B + 0.0535, B + 0.08, B + 0.088], 0.0011, 'rgba(20,60,50,.7)'); vlines(c, B + 0.066, B + 0.08, steps(-0.027, 0.027, 0.0045), 0.0006, 'rgba(20,60,50,.6)'); });
  const c0 = w * Math.SQRT1_2, flip = (p: P2[]) => p.map(([x, y]) => [-x, y] as P2).reverse();
  k.add('lantern', { outer: [...half, ...flip(half).slice(1, -1)], holes: [lit, flip(lit)] }, tubeCore(0, z0, 1, c0), { stock: copper, art: lant, artSide: 0, thickness: 0.004 });
  for (const s of [1, -1] as Side[]) k.add('lantern wing', { outer: half, holes: [lit], creases: [[1, 0, 0]] }, tubeCore(s, z0, 1, c0), { stock: copper, art: lant, artSide: 0, thickness: 0.004 });

  // The block it rises from: a front pleated like a concertina, so that it needs only half the room to fold.
  const bx = 0.33, bh = 0.392, zf = 0.5, zb = -0.33, bandY = [0.052, 0.108, 0.3, 0.352];
  const blockWin = (x0: number, x1: number, n: number, door = -1): P2[][] => {
    const o: P2[][] = [], p = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + p * i, c = x + p / 2, m = 0.0125;
      if (i !== door) o.push(arch(c, 0.008, 0.036, 0.0165, 10));
      for (const y of [0.06, 0.082, 0.118, 0.141, 0.164, 0.187, 0.21, 0.233]) for (const d of [-0.0145, 0.002]) o.push(rect(c + d, y, c + d + m, y + 0.0155));
      o.push(arch(c, 0.258, 0.276, 0.0145, 10));
      for (const d of [-0.0145, 0.002]) { o.push(rect(c + d, 0.308, c + d + m, 0.3215)); o.push(rect(c + d, 0.33, c + d + m, 0.345)); }
    }
    return o;
  };
  const blockArt = (key: string, n: number) => art(key, 1000, (c, b) => {
    courses(c, b[0], b[2], 0.1, bh); c.fillStyle = lime; c.fillRect(b[0], 0, b[2] - b[0], 0.052);
    for (const y of bandY) { c.fillStyle = lime; c.fillRect(b[0], y, b[2] - b[0], 0.0045); hlines(c, b[0], b[2], [y], 0.0007, line); }
    c.fillStyle = lime; const p = (b[2] - b[0]) / n; for (let i = 0; i <= n; i++) c.fillRect(b[0] + p * i - 0.0035, 0.05, 0.007, bh);
    c.strokeStyle = line; c.lineWidth = 0.0009; for (let i = 0; i < n; i++) { const x = b[0] + p * (i + 0.5); c.beginPath(); c.arc(x, 0.036, 0.0195, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(x, 0.276, 0.0175, 0, Math.PI); c.stroke(); }
    c.fillStyle = lime; c.fillRect(b[0], bh - 0.016, b[2] - b[0], 0.02); c.fillStyle = ink; for (const x of steps(b[0], b[2], 0.0094)) c.fillRect(x, bh - 0.0125, 0.004, 0.0055); hlines(c, b[0], b[2], steps(0.006, 0.05, 0.009), 0.0005, brick);
  }, key === 'front' ? [-bx, 0, bx, bh] : undefined);
  const faceSheet: Sheet = { outer: rect(-bx, 0, bx, bh), holes: blockWin(-bx, bx, 14) }, fa = blockArt('front', 14);
  for (const s of [1, -1] as Side[]) for (let i = 0; i < 2; i++) {
    const x0 = (i * bx) / 2, x1 = x0 + bx / 2, near = s > 0 ? x0 : -x1, far = s > 0 ? x1 : -x0;
    const sheet: Sheet = { outer: rect(near, 0, far, bh), holes: faceSheet.holes.filter((q) => q.every(([x]) => x > near - 1e-9 && x < far + 1e-9)), creases: [[1, 0, -near], [1, 0, -far]] };
    k.add('block front', sheet, pleat(s, i, 2, bx, zf, 1), { art: fa, thickness: 0.006 });
    k.add('block lining', { outer: rect(near, 0, far, bh - 0.01), holes: [], creases: sheet.creases }, pleat(s, i, 2, bx, zf - 0.013, 1), { stock: '#7a2417', thickness: 0.002 });
  }
  const tar = (key: string) => art(key, 600, (c, b) => { strokeRect(c, b[0] + 0.012, b[1] + 0.012, b[2] - 0.012, b[3] - 0.012, 0.001, line); hlines(c, b[0], b[2], steps(b[1] + 0.03, b[3], 0.035), 0.0006, brick); });
  for (const s of [1, -1] as Side[]) {
    const gap = 0.122, zt = 0.42, f = (p: P2[]): P2[] => (s > 0 ? p : p.map(([x, z]) => [-x, z] as P2).reverse());
    k.level(s, bh, f([[0, zt], [gap, zt], [gap, zb], [bx + 0.008, zb], [bx + 0.008, zf], [0, zf]]), { name: 'block roof', stock: '#b9836a', art: tar('tar' + s) });
    k.wall(s, bx, { outer: rect(zb, 0, zf, bh), holes: blockWin(zb, zf, 17) }, { name: 'block side', art: blockArt('side', 17), thickness: 0.006 });
    k.wall(s, bx - 0.013, rect(zb, 0, zf, bh - 0.01), { name: 'block lining', stock: '#7a2417', thickness: 0.002 });
    k.end(s, bx, bh, zb, 1, f(rect(gap, 0, bx, bh)), { name: 'block back' });
    // The well the tower stands in is lined, so that nothing beside it hangs in the air.
    k.wall(s, gap, rect(zb, 0, zt, bh), { name: 'well', art: art('well', 700, (c, b) => { courses(c, b[0], b[2], b[1], b[3]); c.fillStyle = 'rgba(90,21,16,.7)'; for (const y of steps(0.03, bh - 0.04, 0.0465)) for (const x of steps(b[0] + 0.03, b[2] - 0.03, 0.05)) c.fillRect(x, y, 0.014, 0.022); }), artSide: 0 });
    k.wall(s, gap + 0.02, rect(-0.27, bh, 0.36, bh + 0.045), { name: 'set-back inner', stock: lime, thickness: 0.004 });
    k.end(s, 0.27, bh + 0.045, -0.27, 1, f(rect(gap + 0.02, bh, 0.27, bh + 0.045)), { name: 'set-back back', stock: lime });
    // A set-back storey with a chimney or two.
    k.wall(s, 0.27, { outer: [[-0.27, bh], [0.36, bh], [0.36, bh + 0.045], [0.3, bh + 0.045], [0.3, bh + 0.075], [0.275, bh + 0.075], [0.275, bh + 0.045], [-0.1, bh + 0.045], [-0.1, bh + 0.075], [-0.125, bh + 0.075], [-0.125, bh + 0.045], [-0.27, bh + 0.045]], holes: Array.from({ length: 14 }, (_, i) => rect(-0.255 + i * 0.0435, bh + 0.013, -0.255 + i * 0.0435 + 0.026, bh + 0.033)) }, { name: 'set-back', stock: lime, thickness: 0.005 });
    k.level(s, bh + 0.045, f(rect(gap + 0.02, -0.27, 0.27, 0.36)), { name: 'set-back roof', stock: slate });
    k.end(s, 0.27, bh + 0.045, 0.36, -1, f(rect(gap + 0.02, bh, 0.27, bh + 0.045)), { name: 'set-back front', stock: lime });
  }
  // The annex, on one side only: the tower rose from a corner, not from the middle.
  const ax = 0.5, ah = 0.3;
  const annex = blockWin(bx, ax, 4).filter((q) => q.every(([, y]) => y < 0.25)), aart = art('annex', 900, (c, b) => { courses(c, b[0], b[2], 0.05, ah); c.fillStyle = lime; for (const y of [0.052, 0.108, 0.255]) c.fillRect(b[0], y, b[2] - b[0], 0.0045); c.fillRect(b[0], ah - 0.014, b[2] - b[0], 0.014); });
  k.wall(1, ax, { outer: rect(-0.3, 0, 0.36, ah), holes: blockWin(-0.3, 0.36, 15).filter((q) => q.every(([, y]) => y < 0.25)) }, { name: 'annex side', art: aart, thickness: 0.006 });
  k.wall(1, ax - 0.013, rect(-0.3, 0, 0.36, ah - 0.01), { name: 'annex lining', stock: '#7a2417', thickness: 0.002 });
  k.level(1, ah, rect(bx, -0.3, ax + 0.006, 0.36), { name: 'annex roof', stock: '#b9836a', art: tar('tarA') });
  k.end(1, ax, ah - 0.01, 0.347, -1, rect(bx, 0, ax, ah - 0.01), { name: 'annex lining', stock: '#7a2417', thickness: 0.002 });
  k.end(1, ax, ah, 0.36, -1, { outer: rect(bx, 0, ax, ah), holes: annex }, { name: 'annex front', art: art('annexf', 900, (c, b) => { courses(c, b[0], b[2], 0.05, ah); c.fillStyle = lime; for (const y of [0.052, 0.108, 0.255]) c.fillRect(b[0], y, b[2] - b[0], 0.0045); c.fillRect(b[0], ah - 0.014, b[2] - b[0], 0.014); }) });
  void level; void wall; void strokeRect;
  return k.done();
}
