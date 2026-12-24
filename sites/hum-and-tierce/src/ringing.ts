// Change ringing. Plain Bob Minor from its place notation, x16x16x16,12, and proofs that it is what it says.
// Notation: rsw.me.uk/blueline/methods/view/Plain_Bob_Minor
export type Row = readonly number[];
export const ROUNDS: Row = [1, 2, 3, 4, 5, 6];
/** One lead: the half lead, its mirror, then 12 at the lead end. */
const LEAD = ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12'] as const;

/** Bells in the named places stay; every other neighbouring pair swaps. */
export function change(row: Row, places: string): Row {
  const next = [...row], fixed = places === 'x' ? [] : [...places].map(Number);
  for (let i = 1; i <= row.length; ) {
    if (fixed.includes(i)) { i++; continue; }
    [next[i - 1], next[i]] = [next[i], next[i - 1]]; i += 2;
  }
  return next;
}
/** Rounds first, then sixty changes; the last is rounds again. */
export function plainBobMinor(): Row[] {
  const rows: Row[] = [ROUNDS];
  for (let lead = 0; lead < 5; lead++) for (const c of LEAD) rows.push(change(rows[rows.length - 1], c));
  return rows;
}
export const METHOD = plainBobMinor();
/** Seconds between neighbouring blows, and the extra beat left open before each handstroke. */
export const GAP = 0.29;
export const rowStart = (i: number) => i * 6 * GAP + Math.floor(i / 2) * GAP;
/** A whole pull's swing takes this long, mouth up to mouth up. */
export const SWING = 1.42;
