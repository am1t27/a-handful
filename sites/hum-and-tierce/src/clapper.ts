// A pendulum in a bell. Pull it, let go, and it is thrown across to the far wall.
import { bell, clamp } from './store.ts';

export const clapper = {
  angle: 0, vel: 0, held: false,
  /** How hard the next blow will land, set by the pull. The swing is then timed to arrive that hard. */
  aim: 0,
  /** Seconds the ball still rests against the wall. Long enough for the eye to see a blow land. */
  rest: 0,
  /** Geometry in metres, refreshed from the bell. */
  pivotY: 0, length: 0, ball: 0, tail: 0, max: 0.3,
  /** How much of the flight below the ball is left. In a flat bell it is cut to a stub, or it would hit the wall first. */
  flight: 1,
};
/** Distance below the ball's centre, in ball radii, once the flight is cut. */
export const flightAt = (k: number, f: number) => (k <= 1 ? k : 1 + (k - 1) * f);
/** And its width there: a stub is slim, not a squashed foot. */
export const flightWide = (k: number, f: number) => (k <= 1.2 ? 1 : 1 - (1 - f) * 0.6);
export function measureClapper() {
  const p = bell.profile, c = clapper;
  c.ball = Math.min(p.bowThickness * 0.95, p.innerAt(p.bowY) * 0.3);
  c.pivotY = p.inner[p.inner.length - 1][1] - p.crownThickness * 0.4;
  c.length = c.pivotY - p.bowY;
  c.tail = c.ball * 2.1 + p.bowY; c.flight = 1;
  // The ball swings up as it swings out, into a narrower part of the bell. Walk it round until it, or the shaft
  // above it, first comes within its own thickness of the wall, then close in on that angle.
  const line = p.inner, r = c.ball * 1.03, touch = (a: number) => {
    const sn = Math.sin(a), cs = Math.cos(a), x = sn * c.length, y = c.pivotY - cs * c.length; let d = Infinity;
    for (let k = 1; k < line.length; k++) { const [x0, y0] = line[k - 1], [x1, y1] = line[k], dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)); d = Math.min(d, Math.hypot(x - x0 - dx * t, y - y0 - dy * t)); }
    if (d <= r) return true;
    for (let k = 2; k < 9; k++) { const u = (k / 10) * c.length, sy = c.pivotY - cs * u; if (sy < p.shoulderY && sn * u + c.ball * 0.25 > p.innerAt(Math.max(0, sy))) return true; }
    for (const [k, w] of [[1.8, 0.42], [2.4, 0.5], [3, 0.52]]) { const u = c.length + flightAt(k, c.flight) * c.ball, sy = c.pivotY - cs * u; if (sy > 0 && sn * u + c.ball * w > p.innerAt(sy)) return true; } // the flight below the ball
    return false;
  };
  // In a flat, wide bell a clapper that hangs level with the lip can never reach it. It gets a longer one, hanging below the mouth.
  let lo = 0, hi = 0.02;
  for (let tries = 0; tries < 60; tries++) { lo = 0; hi = 0.02; while (hi < 1.2 && !touch(hi)) { lo = hi; hi += 0.02; } if (hi < 1.2) break; c.flight = 0.22; c.length *= 1.02; }
  for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (touch(m)) hi = m; else lo = m; }
  c.max = Math.max(0.04, lo);
  c.angle = clamp(c.angle, -c.max, c.max);
}
export function stepClapper(dt: number, onHit: (velocity: number, side: number) => void) {
  const c = clapper;
  if (c.held) { c.vel = 0; c.aim = 0; c.rest = 0; return; }
  if (Math.abs(c.angle) < 3e-3 && Math.abs(c.vel) < 0.02) { c.angle = c.vel = 0; return; }
  if (c.rest > 0) { c.rest -= dt; return; }
  const n = 4, h = dt / n, g = gravity();
  for (let i = 0; i < n; i++) {
    c.vel += (-g * Math.sin(c.angle) - (c.aim > 0 ? 0.6 : 2.1) * c.vel) * h;
    c.angle += c.vel * h;
    if (Math.abs(c.angle) >= c.max) {
      const side = Math.sign(c.angle), speed = Math.abs(c.vel);
      c.angle = side * c.max; c.vel = -c.vel * 0.3;
      if (c.aim > 0) { onHit(c.aim, side); c.aim = 0; c.rest = 0.045; return; }
      else if (speed > 1.4) onHit(clamp((speed - 1.2) / 9, 0.03, 0.3), side); // what is left of the swing, touching the far side
    }
  }
}
/** Wide bells get a slower pendulum, or the clapper would never reach the wall. */
const gravity = () => 26 * Math.min(1, Math.pow(0.5 / clapper.max, 2));
/** 0 to 1 for a pull, to the strength of the blow. A nudge whispers, a full pull shouts, and nothing in between goes backwards. */
export const strength = (pull: number) => 0.03 + 0.97 * Math.pow(clamp(pull), 1.15);
/** Throw the clapper across: `pull` from 0 to 1, towards `side`. */
export function throwClapper(pull: number, side: number) {
  const c = clapper, g = gravity(); c.held = false; c.aim = strength(pull);
  const arrive = 1.1 + 5.4 * clamp(pull); // speed at the wall, plus the climb out of the hang, plus what friction takes
  c.vel = side * Math.sqrt(arrive * arrive + 2 * g * Math.max(0, Math.cos(c.angle) - Math.cos(c.max))) * 1.14;
}
/** One small swing that touches nothing. */
export function nudge() { if (!clapper.held && clapper.vel === 0) { clapper.aim = 0; clapper.vel = -Math.sqrt(2 * gravity() * (1 - Math.cos(clapper.max * 0.42))); } }
