// Fold mechanics. Pure functions, no DOM, no three.js, so scripts/check-folds.ts can run them in Node.
//
// Frame: the gutter is the z axis, y is up, x runs across the spread. Everything is solved in the
// symmetric frame: the two pages stand at plus and minus phi from the vertical plane x = 0, where
// phi is half the opening angle (0 closed, PI/2 flat open). The card as a whole is then turned
// about the gutter by (PI/2 - phi) so that the right page stays on the table.
//
// Every panel is one rigid sheet. Its outline is written in the coordinates it has when the spread
// is open (for a wall: z and y; for a level: x and z; for a face across the gutter: x and y), and its
// rig returns a rigid matrix for any phi. Paper never stretches: nothing here moves a vertex alone.

export type P2 = [number, number];
export type V3 = [number, number, number];

/** A cut sheet: outline, holes, and the crease lines (A x + B y + C = 0) that must not show a cut edge. */
export interface Sheet {
  outer: P2[];
  holes: P2[][];
  creases?: V3[];
}

export type Rig = (phi: number, out: Float32Array, o: number) => void;

export interface Art {
  /** Panels with the same key share one patch of the printed atlas. */
  key: string;
  /** Pixels per unit of paper. */
  ppu?: number;
  /** Outline box used for the patch, in panel coordinates. Defaults to the sheet's own box. */
  box?: [number, number, number, number];
  draw: (c: CanvasRenderingContext2D, box: [number, number, number, number]) => void;
}

export interface Panel {
  name: string;
  sheet: Sheet;
  rig: Rig;
  stock: string;
  art?: Art;
  /** Print for the other side of the sheet. */
  artBack?: Art;
  /** Which side carries the print: 1 front (+n), -1 back, 0 both. */
  artSide: 1 | -1 | 0;
  thickness: number;
  /** 0 card, 1 vellum. */
  vellum: number;
  /** Shift along the panel normal, for stacked layers. */
  lift: number;
}

export interface Seam { a: Panel; pa: P2; b: Panel; pb: P2; name: string }

export interface Building {
  name: string;
  panels: Panel[];
  seams: Seam[];
}

export const PAGE_W = 1;
export const PAGE_H = 1.4;
export const CARD = 0.0055;

const { sin, cos, sqrt, atan2, acos, min, max, hypot } = Math;
export const HALF_PI = Math.PI / 2;
const Q = Math.SQRT1_2;

/** Write a rigid matrix (column major) from an origin and two unit axes; the third is their cross product. */
export function place(
  out: Float32Array, o: number,
  ox: number, oy: number, oz: number,
  px: number, py: number, pz: number,
  qx: number, qy: number, qz: number,
) {
  out[o] = px; out[o + 1] = py; out[o + 2] = pz; out[o + 3] = 0;
  out[o + 4] = qx; out[o + 5] = qy; out[o + 6] = qz; out[o + 7] = 0;
  out[o + 8] = py * qz - pz * qy; out[o + 9] = pz * qx - px * qz; out[o + 10] = px * qy - py * qx; out[o + 11] = 0;
  out[o + 12] = ox; out[o + 13] = oy; out[o + 14] = oz; out[o + 15] = 1;
}

/**
 * A parallelogram linkage. Its foot is at (bx, by) and its level direction leans psi from vertical.
 * The page itself is the linkage with foot 0 and psi = phi. A capsule hung on a wall is a second one.
 */
export interface Link { bx: (phi: number) => number; by: (phi: number) => number; psi: (phi: number) => number; x0: number; y0: number }
const zero = () => 0;
export const PAGE: Link = { bx: zero, by: zero, psi: (p) => p, x0: 0, y0: 0 };

/** Something hung on the wall at x (unsigned) that follows its own angle. y values stay in open-state terms. */
export function hung(x: number, psi: (phi: number) => number): Link {
  return { bx: (p) => x * sin(p), by: (p) => x * cos(p), psi, x0: x, y0: 0 };
}

export type Side = 1 | -1;

/** Wall parallel to the gutter at |x|. Sheet coordinates: (z, y). Outside is -n on the right, +n on the left. */
export const wall = (side: Side, x: number, link = PAGE): Rig => (phi, m, o) => {
  const a = link.psi(phi), d = x - link.x0;
  place(m, o, side * (link.bx(phi) + d * sin(a)), link.by(phi) + d * cos(a), 0, 0, 0, 1, 0, 1, 0);
};

/** Floor or roof at height y, parallel to its page. Sheet coordinates: (signed x, z). Top is -n. */
export const level = (side: Side, y: number, link = PAGE): Rig => (phi, m, o) => {
  const a = link.psi(phi), ux = side * sin(a), uy = cos(a);
  // Origin is where signed x = 0 would be, along the level's own direction.
  place(m, o, side * link.bx(phi) - ux * link.x0, y + link.by(phi) - uy * link.x0, 0, side * ux, side * uy, 0, 0, 0, 1);
};

/** Half of a face that crosses the gutter at z0, hung on walls at |x| = a, creased on x = 0, folding out by dir. */
export const cap = (side: Side, a: number, z0: number, dir: Side): Rig => (phi, m, o) => {
  const s = sin(phi), c = cos(phi);
  place(m, o, 0, a * c, z0 + dir * a * c, s, 0, -side * dir * c, 0, 1, 0);
};

/**
 * One strip of a pleated face hung on walls at |x| = a: n strips a side, every other crease moving out by dir.
 * Strip i counts from the centre line. Sheet coordinates: (signed x, y).
 */
export const pleat = (side: Side, i: number, n: number, a: number, z0: number, dir: Side): Rig => (phi, m, o) => {
  const s = sin(phi), c = cos(phi), w = a / n, out = (n - i) % 2 === 0 ? 0 : 1; // is the strip's inner crease the one that moves out
  const x0 = i * w, z = z0 + dir * out * w * c, k = out ? -dir * c : dir * c;
  // direction of growing |x| is (side s, 0, k)
  place(m, o, 0, a * c, z - k * x0, s, 0, side * k, 0, 1, 0);
};

/** A square tube standing on a V-fold (alpha 45, beta 90): the two panels that are not glued to the page. */
export const tubeFront = (side: Side, z0: number, dir: Side, w: number): Rig => (phi, m, o) => {
  const e = creaseAngle(phi, Math.PI / 4, HALF_PI), fy = sin(e), fz = dir * cos(e), gx = Q * sin(phi), gy = Q * cos(phi), gz = dir * Q;
  place(m, o, side * gx * w, gy * w, z0 + gz * w, -side * gx, gy, gz, 0, fy, fz);
};

/** A card on the tube's axis, c in front of the rear crease. turn 0 lies in the mid-plane, side +-1 swings out to face across. */
export const tubeCore = (side: 0 | Side, z0: number, dir: Side, c: number): Rig => (phi, m, o) => {
  const e = creaseAngle(phi, Math.PI / 4, HALF_PI), fy = sin(e), fz = dir * cos(e), dy = -cos(e), dz = dir * sin(e);
  const s = side * sin(phi), k = side ? cos(phi) : 1;
  place(m, o, 0, dy * c, z0 + dz * c, s, k * dy, k * dz, 0, fy, fz);
};

/**
 * A sheet bent into a vault along the gutter: feet on wall tops (a, h), n narrow strips, constant length.
 * As the feet come together it bows into a tall loop and ends flat. Paper bends, it does not stretch.
 */
export function vault(a: number, h: number, length: number, n: number): Rig[] {
  const ang = new Float64Array(n), px = new Float64Array(n), py = new Float64Array(n), l = length / n;
  let at = -1;
  const solve = (phi: number) => {
    if (phi === at) return;
    at = phi;
    const span = 2 * a * sin(phi);
    const set = (k: number) => { let x = 0; for (let i = 0; i < n; i++) { const t = 1 - (2 * (i + 0.5)) / n; ang[i] = Math.sign(t) * HALF_PI * Math.abs(t) ** k; x += l * cos(ang[i]); } return x; };
    let lo = 0, hi = 3;
    for (let q = 0; q < 44; q++) { const mid = (lo + hi) / 2; if (set(mid) < span) lo = mid; else hi = mid; }
    set((lo + hi) / 2);
    let x = -span / 2, y = h + a * cos(phi);
    for (let i = 0; i < n; i++) { px[i] = x; py[i] = y; x += l * cos(ang[i]); y += l * sin(ang[i]); }
  };
  return Array.from({ length: n }, (_, i) => (phi: number, m: Float32Array, o: number) => { solve(phi); place(m, o, px[i], py[i], 0, 0, 0, 1, cos(ang[i]), sin(ang[i]), 0); });
}

/**
 * Corner gusset: an end face of a box, glued to the roof edge and to the outer wall edge, creased at 45
 * degrees from their shared corner (x, y). Folds in the z direction dir as the box flattens.
 * part 0 is the piece on the roof edge, part 1 the piece on the wall edge. Sheet coordinates: (signed x, y).
 */
export const gusset = (side: Side, part: 0 | 1, x: number, y: number, z0: number, dir: Side, link = PAGE): Rig => (phi, m, o) => {
  const a = link.psi(phi), d = x - link.x0;
  const cx = side * (link.bx(phi) + d * sin(a)), cy = y + link.by(phi) + d * cos(a);
  const e1x = -side * sin(a), e1y = -cos(a); // along the roof, inwards
  const half = cos(a / 2);
  const mm = min(1, Q / max(half, 1e-6)), k = dir * sqrt(max(0, 1 - mm * mm));
  // bisector of e1 and straight down
  const bl = hypot(e1x, e1y - 1) || 1, bx = e1x / bl, by = (e1y - 1) / bl;
  const fx = mm * bx, fy = mm * by, fz = k;
  if (part === 0) {
    const gx = (fx - Q * e1x) / Q, gy = (fy - Q * e1y) / Q, gz = fz / Q;
    // point = corner + (x - xc)(-side e1) + (y - yc)(-g)
    const Px = -side * e1x, Py = -side * e1y, Qx = -gx, Qy = -gy, Qz = -gz;
    place(m, o, cx - side * x * Px - y * Qx, cy - side * x * Py - y * Qy, z0 - y * Qz, Px, Py, 0, Qx, Qy, Qz);
  } else {
    const gx = fx / Q, gy = (fy + Q) / Q, gz = fz / Q;
    const Px = -side * gx, Py = -side * gy, Pz = -side * gz;
    place(m, o, cx - side * x * Px, cy - side * x * Py - y, z0 - side * x * Pz, Px, Py, Pz, 0, 1, 0);
  }
};

/** Half of a pitched roof: foot on the wall top (a, h), arm length arm, ridge over the gutter. Sheet: (z, distance up the slope). */
export const pitch = (side: Side, a: number, h: number, arm: number): Rig => (phi, m, o) => {
  const s = a * sin(phi), rise = sqrt(max(0, arm * arm - s * s));
  place(m, o, side * s, h + a * cos(phi), 0, 0, 0, 1, (-side * s) / arm, rise / arm, 0);
};

/** Elevation of a V-fold's crease above its glue direction. alpha on the page, beta on the panel. */
export function creaseAngle(phi: number, alpha: number, beta: number) {
  const A = cos(alpha), B = sin(alpha) * cos(phi);
  return atan2(B, A) + acos(max(-1, min(1, cos(beta) / hypot(A, B))));
}

/**
 * One panel of a V-fold whose point sits on the gutter at z0 and whose glue lines run towards dir.
 * Sheet coordinates: (distance from the crease, distance along the crease).
 */
export const vee = (side: Side, z0: number, dir: Side, alpha: number, beta: number): Rig => (phi, m, o) => {
  const e = creaseAngle(phi, alpha, beta), sb = sin(beta), cb = cos(beta);
  const fy = sin(e), fz = dir * cos(e);
  const gx = side * sin(alpha) * sin(phi), gy = sin(alpha) * cos(phi), gz = dir * cos(alpha);
  place(m, o, 0, 0, z0, gx / sb, (gy - cb * fy) / sb, (gz - cb * fz) / sb, 0, fy, fz);
};

/** Compose a rig with a fixed offset inside its own sheet, then hinge a new sheet there along the p axis by an angle. */
export const hinge = (parent: Rig, at: V3, angle: (phi: number) => number): Rig => (phi, m, o) => {
  parent(phi, m, o);
  const a = angle(phi), c = cos(a), s = sin(a);
  const px = m[o], py = m[o + 1], pz = m[o + 2], qx = m[o + 4], qy = m[o + 5], qz = m[o + 6], nx = m[o + 8], ny = m[o + 9], nz = m[o + 10];
  const ox = m[o + 12] + at[0] * px + at[1] * qx + at[2] * nx;
  const oy = m[o + 13] + at[0] * py + at[1] * qy + at[2] * ny;
  const oz = m[o + 14] + at[0] * pz + at[1] * qz + at[2] * nz;
  place(m, o, ox, oy, oz, px, py, pz, c * qx + s * nx, c * qy + s * ny, c * qz + s * nz);
};

// ---- sheets -------------------------------------------------------------------------------------

export const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const circle = (cx: number, cy: number, r: number, n = 22): P2[] =>
  Array.from({ length: n }, (_, i) => [cx + r * cos((i / n) * 2 * Math.PI), cy + r * sin((i / n) * 2 * Math.PI)] as P2);

/** Opening with a round head: springing line at y1, foot at y0. */
export function arch(cx: number, y0: number, y1: number, r: number, n = 14): P2[] {
  const out: P2[] = [[cx - r, y0], [cx + r, y0]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; out.push([cx + r * cos(a), y1 + r * sin(a)]); }
  return out;
}

export const area = (p: P2[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };

/** Offset a convex polygon inwards. Returns null when nothing is left. */
export function inset(poly: P2[], d: number): P2[] | null {
  const ccw = area(poly) > 0 ? poly : [...poly].reverse();
  let out: P2[] = ccw;
  for (let i = 0; i < ccw.length; i++) {
    const a = ccw[i], b = ccw[(i + 1) % ccw.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const A = -(b[1] - a[1]) / l, B = (b[0] - a[0]) / l;
    out = clipPoly(out, [A, B, -(A * a[0] + B * a[1]) - d]);
    if (out.length < 3) return null;
  }
  return Math.abs(area(out)) < 1e-6 ? null : out;
}

function clipPoly(p: P2[], [A, B, C]: V3): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const da = A * a[0] + B * a[1] + C, db = A * b[0] + B * b[1] + C;
    if (da >= -1e-9) out.push(a);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out.filter((q, i) => { const n = out[(i + 1) % out.length]; return hypot(q[0] - n[0], q[1] - n[1]) > 1e-7; });
}

/** Keep the part of a sheet where A x + B y + C >= 0. The new boundary is a crease, not a cut. */
export function clip(s: Sheet, line: V3): Sheet {
  const on = (p: P2) => Math.abs(line[0] * p[0] + line[1] * p[1] + line[2]) < 1e-7;
  let outer = clipPoly(s.outer, line);
  const holes: P2[][] = [];
  for (const h of s.holes.map((q) => clipPoly(q, line)).filter((q) => q.length >= 3 && Math.abs(area(q)) > 1e-7)) {
    // A hole that crosses the crease is no longer a hole on either side of it: it is a bite out of the edge.
    const i = h.findIndex((p, k) => on(p) && on(h[(k + 1) % h.length]));
    if (i < 0) { holes.push(h); continue; }
    const path = [...h.slice(i + 1), ...h.slice(0, i + 1)]; // from one end of the bite, round the hole, to the other
    const a = path[0], b = path[path.length - 1], along = (p: P2) => line[1] * p[0] - line[0] * p[1];
    const k = outer.findIndex((p, n) => { const q = outer[(n + 1) % outer.length]; if (!on(p) || !on(q)) return false; const lo = min(along(p), along(q)) - 1e-7, hi = max(along(p), along(q)) + 1e-7; return along(a) >= lo && along(a) <= hi && along(b) >= lo && along(b) <= hi; });
    if (k < 0) { holes.push(h); continue; }
    const p = outer[k], bite = Math.abs(along(a) - along(p)) <= Math.abs(along(b) - along(p)) ? path : [...path].reverse();
    outer = [...outer.slice(0, k + 1), ...bite, ...outer.slice(k + 1)];
  }
  outer = outer.filter((p, n) => { const q = outer[(n + 1) % outer.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
  return { outer, holes, creases: [...(s.creases ?? []), line] };
}

export const box2 = (s: Sheet): [number, number, number, number] => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of s.outer) { a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y); }
  return [a, b, c, d];
};

// ---- a small kit for putting buildings together ----------------------------------------------------

export class Kit {
  panels: Panel[] = [];
  seams: Seam[] = [];
  name: string;
  stock: string;
  constructor(name: string, stock: string) { this.name = name; this.stock = stock; }

  add(name: string, sheet: Sheet | P2[], rig: Rig, o: Partial<Omit<Panel, 'name' | 'sheet' | 'rig'>> = {}): Panel {
    const p: Panel = {
      name, rig, sheet: Array.isArray(sheet) ? { outer: sheet, holes: [] } : sheet,
      stock: this.stock, artSide: 1, thickness: CARD, vellum: 0, lift: 0, ...o,
    };
    this.panels.push(p);
    return p;
  }

  /** Two panels meet here at every angle. */
  seam(name: string, a: Panel, pa: P2, b: Panel, pb: P2) { this.seams.push({ name, a, pa, b, pb }); }

  wall(side: Side, x: number, sheet: Sheet | P2[], o: Partial<Panel> & { link?: Link; name?: string } = {}) {
    const { link, name, ...rest } = o;
    return this.add(name ?? 'wall', sheet, wall(side, x, link), { artSide: side > 0 ? -1 : 1, ...rest });
  }
  level(side: Side, y: number, sheet: Sheet | P2[], o: Partial<Panel> & { link?: Link; name?: string } = {}) {
    const { link, name, ...rest } = o;
    return this.add(name ?? 'level', sheet, level(side, y, link), { artSide: -1, ...rest });
  }
  /** End face of a one-sided box, as two rigid pieces either side of a 45 degree crease from the outer top corner. */
  end(side: Side, x: number, y: number, z0: number, dir: Side, sheet: Sheet | P2[], o: Partial<Panel> & { link?: Link; name?: string } = {}) {
    const { link, name, ...rest } = o;
    const s: Sheet = Array.isArray(sheet) ? { outer: sheet, holes: [] } : sheet;
    // Crease through (side x, y) heading in and down: points nearer the roof have (y - py) < (x - |px|).
    const line: V3 = [-side * Q, Q, (x - y) * Q]; // >= 0: above the crease, the roof piece
    const art = { artSide: (dir < 0 ? 1 : -1) as 1 | -1, ...rest };
    if (art.art && !art.art.box) art.art.box = box2(s); // both pieces share one print
    const roof = clip(s, line), side2 = clip(s, [-line[0], -line[1], -line[2]]);
    const out: Panel[] = [];
    if (roof.outer.length >= 3) out[0] = this.add((name ?? 'end') + ' roof piece', roof, gusset(side, 0, x, y, z0, dir, link), art);
    if (side2.outer.length >= 3) out[1] = this.add((name ?? 'end') + ' wall piece', side2, gusset(side, 1, x, y, z0, dir, link), art);
    if (out[0] && out[1]) {
      this.seam((name ?? 'end') + ' crease', out[0], [side * x, y], out[1], [side * x, y]);
      this.seam((name ?? 'end') + ' crease', out[0], [side * (x - 0.03), y - 0.03], out[1], [side * (x - 0.03), y - 0.03]);
    }
    return out;
  }
  /** A face across the gutter, hung on the walls at |x| = a, creased on the centre line. */
  cap(a: number, z0: number, dir: Side, sheet: Sheet | P2[], o: Partial<Panel> & { name?: string } = {}) {
    const { name, ...rest } = o;
    const s: Sheet = Array.isArray(sheet) ? { outer: sheet, holes: [] } : sheet;
    if (rest.art && !rest.art.box) rest.art.box = box2(s);
    const r = this.add((name ?? 'cap') + ' right', clip(s, [1, 0, 0]), cap(1, a, z0, dir), rest);
    const l = this.add((name ?? 'cap') + ' left', clip(s, [-1, 0, 0]), cap(-1, a, z0, dir), rest);
    this.seam((name ?? 'cap') + ' crease', r, [0, 0], l, [0, 0]);
    this.seam((name ?? 'cap') + ' crease', r, [0, 0.2], l, [0, 0.2]);
    return [r, l];
  }
  done(): Building { return { name: this.name, panels: this.panels, seams: this.seams }; }
}
