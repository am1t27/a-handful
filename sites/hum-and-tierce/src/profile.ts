// The single source of truth. Every other module (drawing, bronze, mould, sound,
// downloads, share link) reads the bell from here. No DOM and no three in this file.

export interface BellParams {
  /** Mouth diameter in metres. */
  lip: number;
  /** Height from lip to crown, as a fraction of the mouth diameter. */
  height: number;
  /** Radius at the waist, as a fraction of the lip radius. */
  waist: number;
  /** Radius at the shoulder, as a fraction of the lip radius. */
  shoulder: number;
  /** Thickness of the sound bow, as a fraction of the mouth diameter. */
  thickness: number;
  /** How far the lip kicks out below the waist. 0 is a straight cone, 1 a trumpet. */
  flare: number;
}
export type ParamKey = keyof BellParams;

export const IDEAL: Readonly<BellParams> = {
  lip: 1.049, height: 0.8, waist: 0.62, shoulder: 0.5, thickness: 0.077, flare: 0.55,
};

export const LIMITS: Readonly<Record<ParamKey, readonly [number, number]>> = {
  lip: [0.4, 2.2],
  height: [0.34, 1.5],
  waist: [0.42, 0.9],
  shoulder: [0.3, 0.8],
  thickness: [0.035, 0.12],
  flare: [0, 1],
};

export const PARAM_KEYS = Object.keys(LIMITS) as ParamKey[];

const clampTo = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** Per-key limits, then the cross constraints that keep the outline a bell. */
export function clampParams(p: BellParams): BellParams {
  const q = { ...p };
  for (const k of PARAM_KEYS) {
    const [lo, hi] = LIMITS[k];
    q[k] = clampTo(Number.isFinite(q[k]) ? q[k] : IDEAL[k], lo, hi);
  }
  // The shoulder may be a little wider than the waist (a barrel) but never a mushroom.
  q.shoulder = Math.min(q.shoulder, q.waist + 0.06);
  // Leave room for a clapper: the wall never takes more than a third of the shoulder.
  q.thickness = Math.min(q.thickness, q.shoulder * 0.3, q.height * 0.2);
  return q;
}

/** Monotone cubic (Fritsch-Carlson) through (x, y). Never overshoots its knots. */
function monotone(xs: number[], ys: number[]) {
  const n = xs.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m.push(0);
    else {
      const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]);
      const w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]);
      m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i]));
    }
  }
  m.push(d[n - 2]);
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = clampTo((x - xs[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return ys[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

export type Pt = readonly [r: number, y: number];

export interface Profile {
  params: BellParams;
  /** Metres. */
  radius: number;
  height: number;
  /** Height where the side ends and the crown dome begins. */
  shoulderY: number;
  /** Outer line, lip to crown centre, `SIDE + CAP` points. Radius falls to 0 at the last one. */
  outer: Pt[];
  /** Inner line, lip to the underside of the crown. Same length as `outer`. */
  inner: Pt[];
  /** Radii as functions of height, valid between 0 and `shoulderY`. */
  outerAt(y: number): number;
  innerAt(y: number): number;
  /** Wall thickness measured level, at a height. */
  bowY: number;
  bowThickness: number;
  crownThickness: number;
}

export const SIDE = 72;
export const CAP = 20;
export const POINTS = SIDE + CAP;

export function buildProfile(raw: BellParams): Profile {
  const params = clampParams(raw);
  const D = params.lip, R = D / 2, H = D * params.height;
  const T = D * params.thickness;
  const W = R * params.waist, S = R * params.shoulder;
  const capH = Math.min(H * 0.13, S * 0.42) + T * 0.35;
  const Ys = H - capH;
  const bowY = Ys * 0.085;
  // Flare moves the lower waist between a straight cone and a tight trumpet.
  const lowMix = 0.62 - params.flare * 0.44;
  const low = W + (R * 0.955 - W) * lowMix;
  const mid = W + (R * 0.955 - W) * lowMix * 0.36;
  const outerAt = monotone(
    [0, bowY, Ys * 0.27, Ys * 0.43, Ys * 0.64, Ys * 0.9, Ys],
    [R, R * 0.955, low, mid, W, W + (S - W) * 0.72, S],
  );
  // The wall is defined at every height as a level offset, so inner is always inside outer:
  // two functions of the same variable with a positive gap cannot cross.
  const wall = monotone(
    [0, bowY, Ys * 0.27, Ys * 0.5, Ys * 0.85, Ys],
    [T * 0.3, T, T * 0.62, T * 0.44, T * 0.42, T * 0.52],
  );
  const innerAt = (y: number) => outerAt(y) - wall(y);
  const crown = T * 0.62;

  const outer: Pt[] = [], inner: Pt[] = [];
  for (let i = 0; i < SIDE; i++) {
    // Denser towards the lip, where the curvature is.
    const u = i / (SIDE - 1), y = Ys * (u * 0.55 + u * u * 0.45);
    outer.push([outerAt(y), y]);
    inner.push([innerAt(y), y]);
  }
  const Si = innerAt(Ys), capHi = capH - crown;
  for (let i = 1; i <= CAP; i++) {
    const a = (i / CAP) * Math.PI * 0.5, c = Math.cos(a), s = Math.sin(a);
    // A superellipse: a crisp shoulder and a nearly flat crown.
    const k = 0.72;
    const rr = i === CAP ? 0 : Math.pow(c, k), yy = Math.pow(s, k * 1.25);
    outer.push([S * rr, Ys + capH * yy]);
    inner.push([Si * rr, Ys + capHi * yy]);
  }
  return { params, radius: R, height: H, shoulderY: Ys, outer, inner, outerAt, innerAt, bowY, bowThickness: T, crownThickness: crown };
}

/** Volume of revolution of a polyline from the axis outwards, in cubic metres. */
function volume(line: Pt[]) {
  let v = 0;
  for (let i = 1; i < line.length; i++) {
    const [r0, y0] = line[i - 1], [r1, y1] = line[i];
    v += (Math.PI / 3) * (r0 * r0 + r0 * r1 + r1 * r1) * (y1 - y0);
  }
  return v;
}
/** Bell metal at 22% tin, kg per cubic metre. Source in README. */
export const DENSITY = 8590;
export const weightOf = (p: Profile) => (volume(p.outer) - volume(p.inner)) * DENSITY;

// ---- share link -------------------------------------------------------------------------------

/** Six numbers as base 36 pairs, so a bell is a 12 letter word in the URL. */
export function encodeBell(p: BellParams): string {
  return PARAM_KEYS.map((k) => {
    const [lo, hi] = LIMITS[k];
    return Math.round(((p[k] - lo) / (hi - lo)) * 46655).toString(36).padStart(3, '0');
  }).join('');
}
export function decodeBell(s: string | null): BellParams | null {
  if (!s || !/^([0-9a-z]{12}|[0-9a-z]{18})$/.test(s)) return null; // twelve letters is an older link, a little coarser
  const n = s.length / 6, top = 36 ** n - 1;
  const p = { ...IDEAL };
  PARAM_KEYS.forEach((k, i) => {
    const [lo, hi] = LIMITS[k];
    p[k] = lo + (parseInt(s.slice(i * n, i * n + n), 36) / top) * (hi - lo);
  });
  return clampParams(p);
}
