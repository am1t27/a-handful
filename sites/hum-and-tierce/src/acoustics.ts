// From an outline to a set of partials. The scaling law (frequency rises with thickness and
// falls with the square of the diameter) is sourced; how the waist, shoulder, height and flare
// pull the partials apart is a design choice that keeps an ideal bell in tune and a funny
// one believably wrong. The page says so.
import { IDEAL, type Profile } from './profile.ts';

export type PartialName = 'hum' | 'prime' | 'tierce' | 'quint' | 'nominal';
export const PARTIAL_NAMES: PartialName[] = ['hum', 'prime', 'tierce', 'quint', 'nominal'];

export interface Partial5 {
  name: PartialName;
  hz: number;
  /** Where a tuned bell of this strike note would have it. */
  idealHz: number;
  cents: number;
  /** Pairs of still lines from lip to crown. */
  m: number;
  /** Height of the still ring as a fraction of the bell, 0 for none. */
  node: number;
}

/** Meridians and ring nodes measured on a church bell by Perrin, Charnley and dePont, 1983, tables 1 and 2:
 *  fundamental 16 cm up from the rim, tierce 29, quint 10, nominal 29, along the surface of a bell 56.6 cm high.
 *  Given here as height, allowing for the slope of the surface. */
export const MODES: Record<PartialName, { ratio: number; m: number; node: number }> = {
  hum: { ratio: 0.5, m: 2, node: 0 },
  prime: { ratio: 1, m: 2, node: 0.23 },
  tierce: { ratio: 1.2, m: 3, node: 0.44 },
  quint: { ratio: 1.5, m: 3, node: 0.14 },
  nominal: { ratio: 2, m: 4, node: 0.44 },
};

/** Strike note in Hz of a bell one metre across: the same paper's bell is 70.2 cm across and its fundamental is 585.9 Hz. */
const REF = 411;

export function strikeHz(p: Profile) {
  const q = p.params;
  return ((REF * (q.thickness / IDEAL.thickness)) / q.lip) * Math.pow(IDEAL.height / q.height, 0.22);
}

export function partialsOf(p: Profile): Partial5[] {
  const q = p.params, f = strikeHz(p);
  const w = q.waist - IDEAL.waist, s = q.shoulder - IDEAL.shoulder;
  const h = Math.log2(q.height / IDEAL.height), fl = q.flare - IDEAL.flare;
  const t = Math.log2(q.thickness / IDEAL.thickness);
  const cents: Record<PartialName, number> = {
    hum: 640 * s + 420 * w - 190 * h - 60 * t,
    prime: -520 * w + 130 * h + 70 * fl,
    tierce: 560 * w - 110 * fl + 60 * h,
    quint: -430 * w + 460 * s - 90 * h + 60 * fl,
    nominal: 0,
  };
  return PARTIAL_NAMES.map((name) => {
    const { ratio, m, node } = MODES[name], idealHz = f * ratio;
    return { name, m, node, idealHz, cents: cents[name], hz: idealHz * Math.pow(2, cents[name] / 1200) };
  });
}

const NOTES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];
export interface Note { name: string; octave: number; cents: number }
export function noteOf(hz: number): Note {
  const midi = 69 + 12 * Math.log2(hz / 440), n = Math.round(midi);
  return { name: NOTES[((n % 12) + 12) % 12], octave: Math.floor(n / 12) - 1, cents: Math.round((midi - n) * 100) };
}

/** One plain sentence about how the bell is in or out of tune. */
export function verdict(ps: Partial5[]): string {
  const worst = ps.reduce((a, b) => (Math.abs(b.cents) > Math.abs(a.cents) ? b : a));
  const c = Math.round(Math.abs(worst.cents)), dir = worst.cents > 0 ? 'sharp' : 'flat';
  if (c < 6) return 'In tune with itself';
  if (c < 30) return `The ${worst.name} is a touch ${dir}`;
  if (c < 80) return `The ${worst.name} is ${dir} by ${c} cents`;
  return `The ${worst.name} is badly ${dir}, ${c} cents out`;
}

const WHO: Record<PartialName, string> = { hum: 'The hum is the deep note that lingers', prime: 'The prime sits right under the note you hear', tierce: 'The tierce gives a bell its sad, minor colour', quint: 'The quint is a quiet fifth above the note', nominal: 'The nominal sets the note you hear' };
/** What the verdict means, for someone who has never tuned anything. */
export function meaning(ps: Partial5[]): string {
  const worst = ps.reduce((a, b) => (Math.abs(b.cents) > Math.abs(a.cents) ? b : a)), c = Math.abs(worst.cents);
  if (c < 6) return 'Its five partials agree, so you hear one clear note.';
  const keys = c / 100, way = worst.cents > 0 ? 'high' : 'low';
  const far = keys < 0.3 ? 'a sliver' : keys < 0.85 ? 'less than one key' : keys < 1.25 ? 'about one key' : keys < 1.75 ? 'over one key' : `about ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven'][Math.min(7, Math.round(keys))]} keys`;
  return `A hundred cents is one piano key. ${WHO[worst.name]}, and here it is ${far} too ${way}.`;
}

/** Everything the synthesis needs to know about a bell. */
export interface Sounding {
  ps: Partial5[];
  /** 0 for a church bell, up to 1 for a thin straight wall, below 0 for a tall trumpet. Spreads or gathers the partials above the nominal. */
  plate: number;
  /** Thickness of the sound bow in metres: thin metal gives its energy to the air sooner. */
  wall: number;
}
/** The bell itself, or one of the same shape whose note is `ratio` times higher. */
export function voiceOf(p: Profile, ratio = 1): Sounding {
  const q = p.params, plate = 1.9 * (q.waist - IDEAL.waist) + 0.35 * (IDEAL.flare - q.flare) - 0.25 * Math.log2(q.height / IDEAL.height);
  return { plate: Math.max(-0.3, Math.min(1, plate)), wall: p.bowThickness / ratio, ps: partialsOf(p).map((x) => ({ ...x, hz: x.hz * ratio, idealHz: x.idealHz * ratio })) };
}
