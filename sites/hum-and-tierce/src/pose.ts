// Every chapter is a pure function of its own scroll progress; between chapters the numbers are blended.
// Nothing here keeps time, so scrolling fast, backwards or to a frozen point always lands on the same frame.
import { clamp, mix, smooth } from './store.ts';
import { view } from './view.ts';

export interface Pose {
  /** Axis as a fraction of the width, lip as a fraction of the height, largest radius (of w) and height (of h). */
  axis: number; lip: number; r: number; h: number;
  /** 1: bells keep their relative size. 0: every bell fills its frame. */
  size: number;
  /** 1: the gudgeons, not the lip, sit at `lip`. */
  hang: number;
  /** 1: the six pits are centred in the window. */
  row: number;
  /** px per metre, worked out from r and h and from where the words are. */
  s: number;
  /** 1: the clapper hangs in the bell. */
  clap: number;
  /** 1: the middle of the bell, not its lip, sits at `lip`. */
  center: number;
  /** 1: the inscription band sits at `lip`. */
  band: number;
  /** Camera to the side, in lip radii. */
  side: number;
  /** 1: split on the axis, drawing to the left. 0: the live scene fills the window. */
  split: number;
  /** The cut runs from `top` to `foot` (fractions of the height); above and below it is plain paper. */
  top: number; foot: number;
  /** Opacity of the drawing, its dimensions and handles, its bell hatching, its mould. */
  sheet: number; dims: number; wall: number; section: number;
  /** Quarter turns of the bell, mouth to the viewer. */
  tilt: number; spin: number; eye: number; dist: number;
  age: number; heat: number; fill: number; turned: number;
  core: number; cope: number; /** the second board, rising into place */ board: number; down: number; mould: number; crack: number; flow: number;
  tower: number; shadow: number; stock: number; relief: number;
}
const REST: Pose = {
  axis: 0.635, lip: 0.795, r: 0.392, h: 1.04, size: 0, hang: 0, row: 0, s: 1, clap: 1, center: 0, band: 0, side: 0, split: 1, top: 0, foot: 1, sheet: 1, dims: 1, wall: 1, section: 0, tilt: 0, spin: 0, eye: -0.42, dist: 8,
  age: 0, heat: 0, fill: 1.002, turned: 0, core: 0, cope: 0, board: 0, down: 0, mould: 0, crack: 0, flow: 0, tower: 0, shadow: 1, stock: 1, relief: 1,
};
const ramp = (a: number, b: number, p: number) => clamp((p - a) / (b - a));
const S = smooth;
/** Bells in the tower: widths of pit in tenor radii. */
export const PIT = 2.86, RATIO = [5 / 3, 3 / 2, 4 / 3, 5 / 4, 9 / 8, 1] as const;
const PITS = RATIO.reduce((s, r) => s + PIT / r, 0) + 0.2;

const CH: Record<string, (p: number, m: boolean) => Partial<Pose>> = {
  'drawing-room': (_p, m) => (m ? { axis: 0.56, lip: view.w > 600 ? 0.76 : 0.725, r: 0.52, h: (view.w > 600 ? 0.76 : 0.725) - (view.copy + 34) / view.h, size: 1, top: (view.copy + 14) / view.h, foot: 1 - 98 / view.h } : { size: 1 }),
  loam: (p, m) => ({
    ...(m ? { axis: 0.5, lip: 0.87, r: 0.35, h: 0.37, top: (view.copy2 + 14) / view.h } : { axis: 0.63, lip: 0.86, r: 0.205, h: 0.62 }),
    eye: 0.55, dist: 5.5, dims: 0, wall: 0, section: 1, fill: 0, stock: 0, clap: 0, mould: 1, shadow: 0,
    core: ramp(0.02, 0.36, p), down: S(0.36, 0.5, p) * (1 - S(0.82, 0.97, p)), board: S(0.36, 0.5, p), cope: ramp(0.51, 0.81, p),
  }),
  pour: (p, m) => ({
    ...(m ? { axis: 0.5, lip: 0.8, r: 0.35, h: 0.33 } : { axis: 0.31, lip: 0.88, r: mix(0.2, 0.285, S(0.78, 1, p)), h: mix(0.6, 0.76, S(0.78, 1, p)) }),
    eye: mix(0.55, 0.1, S(0.6, 1, p)), dist: 5.5, split: 0, sheet: 0, dims: 0, wall: 0, section: 1, stock: 0, clap: 0, mould: 1, shadow: S(0.7, 0.9, p),
    core: 1, cope: 1, board: 1, flow: S(0.03, 0.09, p) * (1 - S(0.44, 0.49, p)), fill: ramp(0.08, 0.47, p) * 1.002, heat: 1 - ramp(0.5, 0.93, p), crack: ramp(0.6, 0.92, p),
  }),
  tuning: (_p, m) => ({
    ...(m ? { axis: 0.5, lip: 0.66, r: Math.min(0.5, (0.66 * view.h - (view.w > 600 ? 275 : 235)) / 1.31 / view.w), h: 9 } : { axis: 0.745, lip: 0.5, r: 0.272, h: 9 }),
    center: 1, tilt: 1, eye: 0.5, dist: 2.1, split: 0, sheet: 0, dims: 0, turned: 1, stock: 0, clap: 0, shadow: 0, core: 1, cope: 1, crack: 1, mould: 1,
  }),
  tower: (_p, m) => ({
    axis: 0.5, row: 1, side: -(PITS / 2 - PIT / 2 - 0.1), hang: 1, lip: m ? 0.2 : 0.248, r: (m ? 1.02 : 0.985) / PITS, h: m ? 0.15 : 0.16,
    eye: 0.7, dist: 17, split: 0, sheet: 0, dims: 0, shadow: 0, tower: 1, crack: 1,
  }),
  weather: (p, m) => ({
    ...(m ? { axis: 0.5, lip: 0.84, r: 0.44, h: 0.36 } : { axis: 0.35, lip: 0.955, r: 0.33, h: 0.76 }),
    split: 0, sheet: S(0.9, 1, p), dims: 0, wall: 0, eye: -0.12, crack: 1, age: ramp(0.02, 0.92, p), shadow: 1 - 0.6 * S(0.8, 1, p),
  }),
  commission: (_p, m) => ({
    ...(m ? { axis: 0.5, lip: 0.57, r: Math.min(0.95, ((0.57 * view.h - (view.w > 600 ? 350 : 305)) * 2.53) / view.w), h: 1.4, stock: 0 } : { axis: 0.75, lip: 0.4, r: 0.7, h: 2.1 }),
    split: 0, sheet: 0, dims: 0, wall: 0, eye: 0.8, band: 1, crack: 1, stock: 0, clap: 0,
  }),
};
export const CHAPTERS = Object.keys(CH);
export function chapter(id: string, p: number): Pose { return { ...REST, ...CH[id](clamp(p), view.mobile) }; }
export function blend(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a; if (t >= 1) return b;
  const o = {} as Pose;
  for (const k in a) o[k as keyof Pose] = mix(a[k as keyof Pose], b[k as keyof Pose], t);
  return o;
}
