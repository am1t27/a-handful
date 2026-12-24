export interface Force {
  n: number; name: string; land: string; sea: string; sail: string;
  kn: string; kmh: string; ms: string; waves: string;
  /** speed drawn on the barb, in knots: the middle of the range, to the nearest five */
  barb: number;
  /** what you would see from a window */
  see: string;
}
export const FORCES: Force[] = [
  { n: 0, name: 'Calm', land: 'Smoke rises vertically.', sea: 'Sea like a mirror.', sail: 'Calm.', kn: 'Under 1 knot', kmh: 'under 1 km/h', ms: '0 to 0.2 m/s', waves: 'None', barb: 0, see: 'Smoke goes straight up' },
  { n: 1, name: 'Light air', land: 'Direction of wind shown by smoke drift, but not by wind vanes.', sea: 'Ripples with the appearance of scales are formed, but without foam crests.', sail: 'Just sufficient to give steerage way.', kn: '1 to 3 knots', kmh: '1 to 5 km/h', ms: '0.3 to 1.5 m/s', waves: '0.1 m', barb: 2, see: 'Smoke drifts, the weathervane does not' },
  { n: 2, name: 'Light breeze', land: 'Wind felt on face; leaves rustle; ordinary vanes moved by wind.', sea: 'Small wavelets, still short, but more pronounced. Crests have a glassy appearance and do not break.', sail: 'All sail set, a man-of-war would go 1 to 2 knots.', kn: '4 to 6 knots', kmh: '6 to 11 km/h', ms: '1.6 to 3.3 m/s', waves: '0.2 m', barb: 5, see: 'Leaves rustle' },
  { n: 3, name: 'Gentle breeze', land: 'Leaves and small twigs in constant motion; wind extends light flag.', sea: 'Large wavelets. Crests begin to break. Perhaps scattered white horses.', sail: 'All sail set, a man-of-war would go 3 to 4 knots.', kn: '7 to 10 knots', kmh: '12 to 19 km/h', ms: '3.4 to 5.4 m/s', waves: '0.6 m', barb: 10, see: 'A light flag is flying' },
  { n: 4, name: 'Moderate breeze', land: 'Raises dust and loose paper; small branches are moved.', sea: 'Small waves, becoming larger; fairly frequent white horses.', sail: 'All sail set, a man-of-war would go 5 to 6 knots.', kn: '11 to 16 knots', kmh: '20 to 28 km/h', ms: '5.5 to 7.9 m/s', waves: '1 m', barb: 15, see: 'Dust and loose paper blow about' },
  { n: 5, name: 'Fresh breeze', land: 'Small trees in leaf begin to sway; crested wavelets form on inland waters.', sea: 'Moderate waves, taking a more pronounced long form; many white horses are formed.', sail: 'Royals could just be carried in chase.', kn: '17 to 21 knots', kmh: '29 to 38 km/h', ms: '8 to 10.7 m/s', waves: '2 m', barb: 20, see: 'Small trees are swaying' },
  { n: 6, name: 'Strong breeze', land: 'Large branches in motion; whistling heard in telegraph wires; umbrellas used with difficulty.', sea: 'Large waves begin to form; the white foam crests are more extensive everywhere.', sail: 'Single-reefed topsails and top-gallant sail.', kn: '22 to 27 knots', kmh: '39 to 49 km/h', ms: '10.8 to 13.8 m/s', waves: '3 m', barb: 25, see: 'Umbrellas are difficult' },
  { n: 7, name: 'Near gale', land: 'Whole trees in motion; inconvenience felt when walking against the wind.', sea: 'Sea heaps up and white foam from breaking waves begins to be blown in streaks.', sail: 'Double-reefed topsails, jib.', kn: '28 to 33 knots', kmh: '50 to 61 km/h', ms: '13.9 to 17.1 m/s', waves: '4 m', barb: 30, see: 'Walking is hard work' },
  { n: 8, name: 'Gale', land: 'Breaks twigs off trees; generally impedes progress.', sea: 'Moderately high waves of greater length; edges of crests begin to break into spindrift.', sail: 'Treble-reefed topsails.', kn: '34 to 40 knots', kmh: '62 to 74 km/h', ms: '17.2 to 20.7 m/s', waves: '5.5 m', barb: 35, see: 'Twigs snap off the trees' },
  { n: 9, name: 'Strong gale', land: 'Slight structural damage occurs (chimney-pots and slates removed).', sea: 'High waves. Crests begin to topple, tumble and roll over. Spray may affect visibility.', sail: 'Close-reefed topsails and courses.', kn: '41 to 47 knots', kmh: '75 to 88 km/h', ms: '20.8 to 24.4 m/s', waves: '7 m', barb: 45, see: 'Slates come off the roof' },
  { n: 10, name: 'Storm', land: 'Seldom experienced inland; trees uprooted; considerable structural damage occurs.', sea: 'Very high waves with long overhanging crests. The surface of the sea takes on a white appearance.', sail: 'Scarcely bears close-reefed main-topsail and reefed fore-sail.', kn: '48 to 55 knots', kmh: '89 to 102 km/h', ms: '24.5 to 28.4 m/s', waves: '9 m', barb: 50, see: 'Trees are uprooted' },
  { n: 11, name: 'Violent storm', land: 'Very rarely experienced; accompanied by wide-spread damage.', sea: 'Exceptionally high waves. Everywhere the edges of the wave crests are blown into froth.', sail: 'Reduced to storm staysails.', kn: '56 to 63 knots', kmh: '103 to 117 km/h', ms: '28.5 to 32.6 m/s', waves: '11.5 m', barb: 60, see: 'Damage as far as I can see' },
  { n: 12, name: 'Hurricane', land: 'Devastation.', sea: 'The air is filled with foam and spray. Sea completely white with driving spray.', sail: 'That which no canvas could withstand.', kn: '64 knots or more', kmh: '118 km/h or more', ms: '32.7 m/s or more', waves: '14 m or more', barb: 65, see: 'I have left the window' },
];
export const wght = (n: number) => Math.round(100 + (800 * n) / 12);
export const wdth = (n: number) => Math.round(50 + (150 * n) / 12);

/** A wind barb for a westerly: the staff points upwind, feathers on its left in the northern hemisphere. */
export function barb(kn: number): string {
  if (kn < 1) return '<circle cx="38" cy="16" r="3"/><circle cx="38" cy="16" r="6.5"/>';
  let d = 'M41 16H4', x = 4, solid = '';
  let left = Math.round(kn / 5) * 5;
  const step = 6.6;
  while (left >= 50) { solid += `M${x} 16L${x - 1.5} 4L${x + 8} 16Z`; x += 13; left -= 50; }
  while (left >= 10) { d += `M${x} 16L${x - 4} 4.5`; x += step; left -= 10; }
  if (left >= 5 && kn >= 3) { if (x === 4) x += step; d += `M${x} 16L${x - 2.1} 10`; }
  return `<path d="${d}"/>${solid ? `<path class="solid" d="${solid}"/>` : ''}<circle class="solid" cx="41" cy="16" r="1.8"/>`;
}
