// Everything about a spread that is a choice, not a mechanism: words, card, inks, table, light, camera.
// Facts checked against research/facts.md, section 2.

export interface View { az: number; el: number; dist: number; x: number; y: number; z: number; sx: number; sy: number }
/**
 * How a building comes down. pull: how hard it falls (openings per second squared). lean: how much of that pull it has
 * while still upright, so a small value topples late. air: drag, for things that are mostly holes. catches: openings where
 * it hangs for a moment. strip: seconds in which something else goes first (panes, the light, the capsules) while the page
 * stays where it is. bare: how long what is left then stands. back: how fast that returns afterwards. slap: bounce at the bottom.
 */
export interface Fall { up: number; pull: number; lean: number; air: number; catches: number[]; strip: number; bare: number; back: number; slap: number }
export interface Spread {
  id: string; name: string; short: string; where: string;
  was: string; lost: string; opened: string; gone: string; goneNote: string;
  stock: string; ink: string; /** ink for small type on the year pages, which are often in shade */ small: string; tint: string; table: string; text: 'light' | 'dark';
  fill: string; fillPower: number; bounce: string;
  lamp: [number, number]; // azimuth from the reader, elevation, in degrees
  fall: Fall; /** which side of the frame the words are on, on wide screens */ words: 'left' | 'right';
  wide: { shut: View; open: View }; tall: { shut: View; open: View };
}

const v = (az: number, el: number, dist: number, x: number, y: number, z: number, sx = 0, sy = 0): View => ({ az, el, dist, x, y, z, sx, sy });

// One camera per building, at rest and standing.
const VIEWS: Record<string, { wide: { shut: View; open: View }; tall: { shut: View; open: View } }> = {
  // Low and wide: a quarter-mile of glass seen along its side.
  crystal: { wide: { shut: v(47, 23, 3.75, 0.42, 0.12, 0.02, 0.36, -0.2), open: v(23, 17, 3.75, 0.08, 0.16, 0.1, 0.3, -0.26) }, tall: { shut: v(44, 28, 5.9, 0.44, 0.12, 0.05, 0, -0.1), open: v(28, 23, 6.6, 0.04, 0.14, 0.05, 0, -0.12) } },
  // From the avenue, book on the left, words on the right.
  penn: { wide: { shut: v(33, 36, 3.9, 0.42, 0.08, 0.05, -0.42, -0.18), open: v(52, 31, 3.75, 0.14, 0.12, 0.02, -0.43, -0.19) }, tall: { shut: v(34, 38, 6.0, 0.44, 0.1, 0.05, 0, -0.17), open: v(50, 33, 6.4, 0.1, 0.12, 0, 0, -0.12) } },
  // From the pavement: the top does not fit.
  singer: { wide: { shut: v(63, 24, 3.05, 0.42, 0.16, -0.12, 0.42, -0.2), open: v(40, 13, 3.2, 0.02, 0.5, 0.25, 0.24, 0.12) }, tall: { shut: v(48, 30, 5.9, 0.44, 0.12, 0.0, 0, -0.1), open: v(38, 20, 7.0, 0.04, 0.3, 0.1, 0, -0.2) } },
  // Close, under the lattice.
  hall: { wide: { shut: v(31, 36, 3.55, 0.46, 0.1, 0.06, 0.44, -0.2), open: v(34, 23, 3.05, 0.06, 0.15, 0.12, 0.27, -0.3) }, tall: { shut: v(40, 30, 5.6, 0.46, 0.12, 0.05, 0, -0.12), open: v(34, 26, 5.7, 0.04, 0.14, 0.05, 0, -0.08) } },
  // From above, down the shafts.
  nakagin: { wide: { shut: v(30, 36, 3.9, 0.44, 0.08, 0.05, 0.46, -0.2), open: v(38, 42, 3.85, 0.0, 0.3, 0.0, 0.26, -0.06) }, tall: { shut: v(32, 40, 6.1, 0.44, 0.1, 0.05, 0, -0.1), open: v(36, 39, 7.3, 0.04, 0.26, 0, 0, -0.1) } },
};

export const SPREADS: Spread[] = [
  {
    id: 'crystal-palace', opened: '1851', gone: '1936', goneNote: 'Fire', name: 'The Crystal Palace', short: 'Crystal Palace', where: 'Hyde Park, London, 1851',
    was: 'Joseph Paxton first drew it on pink blotting paper, at a railway meeting. It took 293,000 panes of glass, and eighty glaziers who could fix over 18,000 of them in a week.',
    lost: 'Taken down and rebuilt at Sydenham in 1854. Lost to fire on 30 November 1936.',
    stock: '#cfe2ec', ink: '#1d2f9e', small: '#111f7a', tint: '#8fb4dd', table: '#2a41c8', text: 'light',
    // Taken down to be used again: the panes first, tier by tier from the top, then the bare ribs, then the frame.
    fall: { up: 1.5, pull: 15, lean: 1, air: 0, catches: [], strip: 0.44, bare: 0.12, back: 2.6, slap: 1.3 }, words: 'left',
    fill: '#7f8df2', fillPower: 0.44, bounce: '#5b74c9', lamp: [50, 36], ...VIEWS.crystal,
  },
  {
    id: 'pennsylvania-station', opened: '1910', gone: '1963', goneNote: 'Madison Square Garden', name: 'Pennsylvania Station', short: 'Penn Station', where: 'New York, 1910',
    was: 'The waiting room was 150 feet high, which is a lot of room to wait in. Twenty-two stone eagles sat outside and kept watch.',
    lost: 'Demolished from 28 October 1963 for Madison Square Garden. One of its statues, Day, was photographed in a New Jersey dump.',
    stock: '#e6b3a6', ink: '#6d1233', small: '#3f0419', tint: '#cf8279', table: '#a3255a', text: 'light',
    // Heavy, and in stages.
    fall: { up: 1.8, pull: 11, lean: 0.8, air: 0, catches: [0.74, 0.42], strip: 0, bare: 0, back: 3, slap: 0.8 }, words: 'right',
    fill: '#c06a9c', fillPower: 0.42, bounce: '#b4566a', lamp: [62, 34], ...VIEWS.penn,
  },
  {
    id: 'singer-building', opened: '1908', gone: '1969', goneNote: 'One Liberty Plaza', name: 'Singer Building', short: 'Singer', where: 'New York, 1908',
    was: 'For about a year it was the tallest building in the world, and fifty cents bought a view thirty miles wide. It is too tall for this book as well, so it has to be folded in on the diagonal.',
    lost: 'Pulled down from 1967 to 1969. No taller building had ever been demolished.',
    stock: '#c9502f', ink: '#5a1510', small: '#ffe9cf', tint: '#8f2c1b', table: '#ebb322', text: 'dark',
    // A tall thing topples: nothing, nothing, then all of it.
    fall: { up: 2.0, pull: 9.5, lean: 0.05, air: 0, catches: [], strip: 0, bare: 0, back: 3, slap: 1.5 }, words: 'left',
    fill: '#d98a5a', fillPower: 0.42, bounce: '#b8532a', lamp: [92, 38], ...VIEWS.singer,
  },
  {
    id: 'hall-of-nations', opened: '1972', gone: '2017', goneNote: 'Overnight', name: 'Hall of Nations', short: 'Hall of Nations', where: 'New Delhi, 1972',
    was: 'Architect Raj Rewal and engineer Mahendra Raj spanned 78 metres with nothing in the middle. The concrete went up bamboo scaffolding in baskets and was poured by hand.',
    lost: 'Demolished overnight in April 2017, while a court case was still pending.',
    stock: '#c8ccd2', ink: '#2b2740', small: '#0e0b22', tint: '#a4a1a9', table: '#f78a1f', text: 'dark',
    // Overnight: the lamp goes down, it folds in the dark, and the light comes back on a shut page.
    fall: { up: 1.7, pull: 11, lean: 0.8, air: 1.5, catches: [], strip: 0.32, bare: 0.04, back: 1.9, slap: 0.35 }, words: 'left',
    fill: '#c98796', fillPower: 0.44, bounce: '#a99aa0', lamp: [82, 32], ...VIEWS.hall,
  },
  {
    id: 'nakagin-capsule-tower', opened: '1972', gone: '2022', goneNote: 'Taken apart', name: 'Nakagin Capsule Tower', short: 'Nakagin', where: 'Tokyo, 1972',
    was: 'Kisho Kurokawa hung 140 capsules on two towers, each on four bolts, so that old ones could be swapped for new. None ever was.',
    lost: 'Taken apart from 12 April 2022. Twenty-three capsules were kept.',
    stock: '#f1efe9', ink: '#173f37', small: '#0c2a24', tint: '#9fc0ac', table: '#8dbb9f', text: 'dark',
    // Taken apart: the capsules go from the top, one face a beat behind the other, two bare shafts stand, then the page shuts.
    fall: { up: 1.9, pull: 10, lean: 0.6, air: 0, catches: [], strip: 1.05, bare: 0.2, back: 4, slap: 0.9 }, words: 'left',
    fill: '#8fb9b4', fillPower: 0.5, bounce: '#9cc0a4', lamp: [62, 36], ...VIEWS.nakagin,
  },
];

export const COVER = {
  board: '#f4b9b2', liner: '#7e1428', letter: '#7e1428', hole: '#fff1dd', table: '#c63624', fill: '#e0707c', fillPower: 0.42, bounce: '#d06a62', lamp: [84, 24] as [number, number],
  wide: v(24, 31, 3.35, 0.5, 0.1, -0.02, 0.26, -0.1), tall: v(20, 42, 6.0, 0.5, 0.12, 0.0, 0, -0.17),
};
export const BLANK = {
  stock: '#f3efe8', ink: '#5a4a86', table: '#b9a6e0', fill: '#9f92d8', fillPower: 0.46, bounce: '#b7a3dc', lamp: [84, 24] as [number, number],
  wide: v(14, 52, 5.8, 0, 0, 0.05, 0.3, -0.05), tall: v(8, 56, 8.6, 0, 0, 0, 0, -0.3),
};
