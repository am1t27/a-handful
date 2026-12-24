// The bell everyone is looking at. Change it here and the drawing, the bronze, the mould and the sound follow.
import { IDEAL, buildProfile, clampParams, decodeBell, weightOf, type BellParams, type Profile } from './profile.ts';
import { partialsOf, strikeHz, noteOf, voiceOf, type Partial5, type Note, type Sounding } from './acoustics.ts';

export interface Bell { params: BellParams; profile: Profile; partials: Partial5[]; voice: Sounding; strike: number; note: Note; weight: number; text: string }

const query = new URLSearchParams(location.search);
export const flags = {
  nogl: query.has('nogl'),
  /** Opened from a link that carries a bell. */
  sent: query.has('bell') && !!decodeBell(query.get('bell')) && !query.has('freeze') && document.documentElement.classList.contains('sent'), // the head script leaves it out for the person who made the link
  freeze: query.has('freeze') ? Number(query.get('freeze')) || 0 : null,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { flags.reduced = e.matches; });

export const MAX_TEXT = 28;
/** Only what the relief can carry: letters, digits and simple punctuation. */
export const cleanText = (s: string) => s.normalize('NFC').replace(/[^\p{Script=Latin}\d .,:;'&!?()+-]/gu, '').replace(/\s+/g, ' ').slice(0, MAX_TEXT);

function derive(raw: BellParams, text: string): Bell {
  const profile = buildProfile(raw), strike = strikeHz(profile);
  return { params: profile.params, profile, partials: partialsOf(profile), voice: voiceOf(profile), strike, note: noteOf(strike), weight: weightOf(profile), text };
}

const listeners = new Set<(b: Bell) => void>();
export let bell: Bell = derive(decodeBell(query.get('bell')) ?? IDEAL, cleanText(query.get('text') ?? (query.has('bell') ? '' : 'Vivos voco')));
export const onBell = (fn: (b: Bell) => void) => { listeners.add(fn); fn(bell); };
export function setBell(patch: Partial<BellParams>) {
  bell = derive(clampParams({ ...bell.params, ...patch }), bell.text);
  for (const fn of listeners) fn(bell);
}
export function setText(text: string) {
  bell = { ...bell, text: cleanText(text) };
  for (const fn of listeners) fn(bell);
}

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
