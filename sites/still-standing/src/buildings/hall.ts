// Hall of Nations. Two V-folds back to back: the near half and the far half fall away from each other
// and only meet when the spread is flat. At 45 degrees on the page and 45 degrees of rise the faces are
// made of equilateral triangles, which is what the real space frame was made of.
import { inset, vee, Kit, type Art, type P2, type Sheet, type Side } from '../fold.ts';

const A = Math.PI / 4, B = Math.PI / 3; // cos B = cos 45 * cos 45
const C60 = 0.5, S60 = Math.sqrt(3) / 2;

const pt = (i: number, j: number, u: number): P2 => [S60 * i * u, C60 * i * u + j * u];

/** Trapezoid of triangles: n units along the ground, k rows up. open lists doorways as [first unit, units wide]. */
function lattice(n: number, k: number, u: number, m: number, open: [number, number][], feet: boolean): Sheet {
  const holes: P2[][] = [], h = m / 2;
  const inDoor = (i: number, j: number, up: boolean) => open.some(([a, w]) => i >= a && i + j + (up ? 1 : 2) <= a + w);
  for (let j = 0; j < k; j++) for (let i = 0; i + j < n; i++) {
    if (!inDoor(i, j, true) && !(feet && j === 0)) { const t = inset([pt(i, j, u), pt(i + 1, j, u), pt(i, j + 1, u)], h); if (t) holes.push(t); }
    if (i + j < n - 1 && !inDoor(i, j, false)) { const t = inset([pt(i + 1, j, u), pt(i + 1, j + 1, u), pt(i, j + 1, u)], h); if (t) holes.push(t); }
  }
  // The outline: along the ground from the crease, in and out of the feet, then up and back along the top.
  const w = h / S60, outer: P2[] = [];
  const g = (s: number): P2 => [S60 * s, C60 * s];
  const notch = (a: number, span: number) => {
    const s0 = a * u + w, s1 = (a + span) * u - w, apex = pt(a, span, u);
    // down the bisector of a 60 degree corner by h / sin 30
    const mid = g((a + span / 2) * u), dx = mid[0] - apex[0], dy = mid[1] - apex[1], l = Math.hypot(dx, dy);
    outer.push(g(s0), [apex[0] + (dx / l) * m, apex[1] + (dy / l) * m], g(s1));
  };
  outer.push([0, 0]);
  for (let i = 0; i < n; ) {
    const door = open.find(([a]) => a === i);
    if (door) { notch(i, door[1]); i += door[1]; } else { if (feet) notch(i, 1); i++; }
  }
  outer.push(g(n * u));
  const top = pt(n - k, k, u);
  outer.push([top[0] + h * 0.6, top[1] + h], [0, k * u + h]);
  return { outer, holes };
}

function concrete(key: string, n: number, k: number, u: number, m: number): Art {
  return {
    key, ppu: 900,
    draw(c, [x0, y0, x1, y1]) {
      // Board marks from the wooden moulds, and a cast node at every joint.
      c.lineWidth = 0.0011; c.strokeStyle = 'rgba(70,72,86,.34)';
      const run = (ax: number, ay: number, bx: number, by: number) => { const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l; for (const o of [-0.22, 0.22]) { c.beginPath(); c.moveTo(ax + nx * m * o, ay + ny * m * o); c.lineTo(bx + nx * m * o, by + ny * m * o); c.stroke(); } };
      for (let j = 0; j <= k; j++) for (let i = 0; i + j <= n; i++) {
        const p = pt(i, j, u), a = pt(i + 1, j, u), b = pt(i, j + 1, u);
        if (i + j < n) { run(p[0], p[1], a[0], a[1]); run(p[0], p[1], b[0], b[1]); run(a[0], a[1], b[0], b[1]); }
      }
      for (let j = 0; j <= k; j++) for (let i = 0; i + j <= n; i++) {
        const p = pt(i, j, u);
        c.fillStyle = '#d6d9dd'; c.beginPath(); c.arc(p[0], p[1], m * 0.62, 0, 7); c.fill();
        c.fillStyle = 'rgba(70,72,86,.55)'; c.beginPath(); c.arc(p[0], p[1], m * 0.16, 0, 7); c.fill();
        c.strokeStyle = 'rgba(70,72,86,.4)'; c.beginPath(); c.arc(p[0], p[1], m * 0.44, 0, 7); c.stroke();
      }
      void x0; void y0; void x1; void y1;
    },
  };
}

export function hall(stock = '#d6d9dd', inner = '#aeb3bf') {
  const k = new Kit('Hall of Nations', stock);
  const N = 8, R = 4, u = 0.1, m = 0.0165, half = (N * u) / Math.SQRT2;
  const n2 = 7, u2 = 0.0985, z2 = (n2 * u2) / Math.SQRT2;
  const face = lattice(N, R, u, m, [[3, 2]], true), back = lattice(n2, R, u2, 0.011, [[3, 2]], true);
  const art = concrete('hall-outer', N, R, u, m), art2 = concrete('hall-inner', n2, R, u2, 0.011);

  for (const dir of [-1, 1] as Side[]) {
    const pair = ([1, -1] as Side[]).map((side) => k.add(`${dir < 0 ? 'near' : 'far'} face`, face, vee(side, -dir * half, dir, A, B), { artSide: (side * (dir < 0 ? 1 : -1)) as Side, art, artBack: art, thickness: 0.009 }));
    k.seam('corner', pair[0], [0, 0], pair[1], [0, 0]); k.seam('corner', pair[0], [0, R * u], pair[1], [0, R * u]);
    for (const side of [1, -1] as Side[]) k.add('inner frame', back, vee(side, -dir * z2, dir, A, B), { artSide: 0, art: art2, stock: inner, thickness: 0.006 });
  }

  // The flat top: two layers of frame on a pair of paper legs, creased along the gutter.
  const roof = (cells: number, h: number, mm: number): Sheet => {
    const r = cells * h, holes: P2[][] = [], node = (i: number, j: number): P2 => [(i - j) * h, -r + (i + j) * h];
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const a = node(i, j), b = node(i + 1, j), c = node(i + 1, j + 1), d = node(i, j + 1);
      for (const t of [[a, b, c], [a, c, d]] as P2[][]) { if ((t[0][0] + t[1][0] + t[2][0]) > 1e-6) { const q = inset(t, mm / 2); if (q) holes.push(q); } }
    }
    return { outer: [[0, -r], [r, 0], [0, r]], holes, creases: [[1, 0, 0]] };
  };
  const mirror = (s: Sheet): Sheet => ({ outer: s.outer.map(([x, y]) => [-x, y]), holes: s.holes.map((q) => q.map(([x, y]) => [-x, y] as P2)), creases: s.creases });
  const top = R * u * Math.SQRT1_2;
  const a = roof(4, 0.0683, 0.015), b = roof(4, 0.058, 0.010);
  const ra = k.level(1, top - 0.004, a, { name: 'roof', thickness: 0.008 }), la = k.level(-1, top - 0.004, mirror(a), { name: 'roof', thickness: 0.008 });
  k.level(1, top - 0.05, b, { name: 'under roof', stock: inner }); k.level(-1, top - 0.05, mirror(b), { name: 'under roof', stock: inner });
  k.seam('roof crease', ra, [0, 0.1], la, [0, 0.1]);

  const lx = 0.15, lz = 0.085, ly = top - 0.006;
  const leg: Sheet = { outer: [[-lz, 0], [-lz + 0.02, 0], [-0.004, ly * 0.62], [0.004, ly * 0.62], [lz - 0.02, 0], [lz, 0], [0.018, ly - 0.02], [lz, ly - 0.02], [lz, ly], [-lz, ly], [-lz, ly - 0.02], [-0.018, ly - 0.02]], holes: [] };
  for (const side of [1, -1] as Side[]) k.wall(side, lx, leg, { name: 'leg', stock: inner });
  return k.done();
}
