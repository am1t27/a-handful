import type { Lamp, Pt } from './model/util.ts';

/** Names go out in this order. Plausible, ordinary, and none of them claims to be a real place on our network. */
export const NAMES = ['Oatway Central', 'Millfield', 'Damp Lane', 'Sedge Road', 'Barley Cross', 'Weirside', 'Kiln Street', 'Nether Green', 'Culvert Park', 'Fernhouse', 'Lower Quay', 'Osier Bank', 'Tannery', 'Cellar Hill', 'Mossgate', 'Granary', 'Leat Bridge', 'Spore Hill', 'Peat Works', 'Rushmere', 'Loam Street', 'Undercliff', 'Brook End', 'Old Pump'];
export const LINES = [
  { name: 'Bran line', color: '#d3202b' },
  { name: 'Groat line', color: '#0a56b8' },
  { name: 'Husk line', color: '#0d8a4f' },
  { name: 'Kernel line', color: '#7a3fa5' },
  // Only very busy plans need these two.
  { name: 'Grist line', color: '#0b7f8c' },
  { name: 'Meal line', color: '#b8397a' },
];
export const MAX_STATIONS = 16;
/** Centimetres along the longer side of the dish, after the 17 cm panel in the 2010 study. */
export const PANEL_CM = 17;

export type Preset = { id: string; label: string; note: string; stations: { p: Pt; name: string }[]; light: Lamp[]; lightTall?: Lamp[] };
// Positions are fractions of the dish; light radii are fractions of its shorter side.
const s = (name: string, x: number, y: number) => ({ name, p: [x, y] as Pt });
// Tokyo: approximate longitudes and latitudes, projected and then nudged apart where stations would touch.
const geo = (name: string, lon: number, lat: number) => s(name, 0.06 + ((lon - 139.1) / 1.32) * 0.88, 0.07 + ((36.42 - lat) / 1.2) * 0.86);
export const PRESETS: Preset[] = [
  { id: 'bay', label: 'A bay', note: 'A lamp shines on the water. Slime mould avoids light, so the line goes round.', light: [{ x: 0.5, y: 1.12, r: 0.52 }, { x: 0.41, y: 0.86, r: 0.25 }, { x: 0.585, y: 0.82, r: 0.28 }, { x: 0.52, y: 0.64, r: 0.17 }], lightTall: [{ x: 0.5, y: 1.0, r: 0.25 }, { x: 0.53, y: 0.86, r: 0.22 }, { x: 0.5, y: 0.71, r: 0.17 }],
    stations: [s('Oatway Central', 0.5, 0.26), s('Lower Quay', 0.3, 0.52), s('Osier Bank', 0.71, 0.5), s('Weirside', 0.2, 0.8), s('Undercliff', 0.84, 0.78), s('Mossgate', 0.12, 0.3), s('Granary', 0.32, 0.14), s('Sedge Road', 0.72, 0.15), s('Fernhouse', 0.9, 0.34)] },
  { id: 'valley', label: 'A valley', note: 'Lamps shine on the high ground. The plan follows the river, as plans do.', light: [{ x: 0.2, y: 0.02, r: 0.38 }, { x: 0.56, y: 0.06, r: 0.3 }, { x: 0.42, y: 0.98, r: 0.33 }, { x: 0.84, y: 0.98, r: 0.4 }],
    stations: [s('Oatway Central', 0.45, 0.5), s('Brook End', 0.08, 0.62), s('Leat Bridge', 0.23, 0.55), s('Tannery', 0.34, 0.36), s('Kiln Street', 0.6, 0.43), s('Cellar Hill', 0.68, 0.62), s('Peat Works', 0.8, 0.38), s('Rushmere', 0.93, 0.52), s('Old Pump', 0.87, 0.16), s('Nether Green', 0.14, 0.86)] },
  { id: 'tokyo', label: 'Around Tokyo', note: '{n} places near Tokyo, laid out approximately (the study used 36). Lamps stand in for the bay and the hills.', light: [{ x: 0.55, y: 0.83, r: 0.15 }, { x: 0.0, y: 0.56, r: 0.24 }, { x: 0.93, y: 0.98, r: 0.2 }],
    stations: [geo('Tokyo', 139.77, 35.69), geo('Yokohama', 139.6, 35.43), geo('Chiba', 140.13, 35.6), geo('Omiya', 139.66, 35.93), geo('Kawagoe', 139.47, 35.9), geo('Hachioji', 139.33, 35.63), geo('Odawara', 139.16, 35.27), geo('Kumagaya', 139.4, 36.15), geo('Oyama', 139.8, 36.31), geo('Tsukuba', 140.08, 36.1), geo('Narita', 140.33, 35.79), geo('Kisarazu', 139.99, 35.37), geo('Kashiwa', 139.98, 35.87), geo('Ome', 139.24, 35.82), geo('Takasaki', 139.14, 36.33), geo('Tachikawa', 139.53, 35.69)] },
];

/** The hero, laid out by hand for a wide and a tall frame. y runs from the lower edge of the sign (top) to the foot of the screen (bottom). */
type Hero = { stations: [string, number, number][]; frame: [number, number]; top: number; bottom: number };
export const HERO: { wide: Hero; tall: Hero } = {
  wide: { frame: [1440, 900], top: 0.282, bottom: 1, stations: [['Oatway Central', 0.445, 0.42], ['Millfield', 0.07, 0.3], ['Weirside', 0.29, 0.2], ['Kiln Street', 0.545, 0.88], ['Sedge Road', 0.655, 0.27], ['Mossgate', 0.79, 0.68], ['Granary', 0.925, 0.37], ['Undercliff', 0.975, 0.93], ['Damp Lane', 0.42, 0.74]] },
  tall: { frame: [390, 844], top: 0.4, bottom: 0.81, stations: [['Oatway Central', 0.42, 0.42], ['Millfield', 0.1, 0.2], ['Sedge Road', 0.7, 0.15], ['Weirside', 0.16, 0.66], ['Mossgate', 0.82, 0.46], ['Granary', 0.6, 0.8], ['Undercliff', 0.87, 0.86]] },
};
