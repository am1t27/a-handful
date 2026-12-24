export type Canopy = { id: string; name: string; note: string; a: string; b: string; pattern: 0 | 1 | 2 | 3; colour: string };
// pattern: 0 plain, 1 alternating panels, 2 drops printed on the cloth, 3 band at the hem
export const CANOPIES: Canopy[] = [
  { id: 'giboulee', name: 'Giboulée', note: 'Heavy, sudden, often with hail in it. March is full of them.', a: '#d3212c', b: '#d3212c', pattern: 0, colour: 'red' },
  { id: 'ondee', name: 'Ondée', note: 'Sudden and short. Over before you find a doorway.', a: '#f0a6b4', b: '#f0a6b4', pattern: 0, colour: 'pink' },
  { id: 'grain', name: 'Grain', note: 'A short burst that brings the wind with it.', a: '#e7a613', b: '#f3e3bd', pattern: 1, colour: 'mustard and cream' },
  { id: 'deluge', name: 'Déluge', note: 'Torrential. Stay in the doorway.', a: '#0f7078', b: '#0b5a62', pattern: 3, colour: 'teal with a white band' },
  { id: 'crachin', name: 'Crachin', note: 'Very fine, and it gets through everything.', a: '#23305e', b: '#dfe6ea', pattern: 2, colour: 'navy with printed drops' },
  { id: 'bruine', name: 'Bruine', note: 'Fine rain in drops almost too small to see.', a: '#a9d3c0', b: '#a9d3c0', pattern: 0, colour: 'mint' },
];
export const WOODS = [
  { id: 'chestnut', name: 'Chestnut', dark: '#4a2614', light: '#a5653a' },
  { id: 'malacca', name: 'Malacca', dark: '#7a4a22', light: '#cf9a5c' },
  { id: 'whangee', name: 'Whangee', dark: '#9a7b45', light: '#e2cb94' },
];
