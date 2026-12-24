import '@fontsource-variable/grenze-gotisch/wght.css';
import '@fontsource/grenze/latin-400.css';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-600.css';
import './style.css';
import { bell, clamp, flags, mix, onBell, setBell, smooth } from './store.ts';
import { ease, fitScale, inkOf, keepClear, measure, stockSize, trueScale, view, type Box } from './view.ts';
import { blend, chapter, CHAPTERS, PIT, RATIO, type Pose } from './pose.ts';
import { buildHandles, dragging, drawFrame, frameClapName, redraw, remeasure } from './drawing.ts';
import { excite, ring, stepRing } from './ring.ts';
import { noteOf } from './acoustics.ts';
import { clapper, measureClapper, nudge, stepClapper, strength, throwClapper } from './clapper.ts';
import { audioRunning, playStrike, prepare, unlock } from './audio.ts';
import { Stage } from './gl/stage.ts';
import { Flat } from './flat.ts';
import { initPanel, frameScale, kg, placeScale } from './panel.ts';
import { angles, frameSteps, frameStrings, frameThermo, frameNumbers, frameTower, frameYears, layoutMethod, initCommission, initNav, initStrings, initTower, typing } from './chapters.ts';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const root = document.documentElement;

// ---- live scene, or a drawing of it ------------------------------------------------------------------
let stage: Stage | null = null;
if (!flags.nogl) { try { stage = new Stage($('#live')); } catch { stage = null; } }
const flat = stage ? null : new Flat();
root.classList.toggle('nogl', !stage);

// ---- scroll ------------------------------------------------------------------------------------------
const els = CHAPTERS.map((id) => document.getElementById(id)!);
let tops: number[] = [], spans: number[] = [];
/** Where the reader is, in chapters, so a new window size can put them back there. */
let here: Place = { index: 0, p: 0, next: 0 };
function layout() {
  measure();
  if (view.mobile) {
    const top = document.querySelector('#drawing-room .hold')!.getBoundingClientRect().top, em = parseFloat(getComputedStyle(root).fontSize);
    view.copy = $('h1').getBoundingClientRect().bottom - top + em * 4.9; // three lines of text, whichever they are
    const loam = document.querySelector('#loam .hold')!.getBoundingClientRect().top; view.copy2 = $('#loam .copy').getBoundingClientRect().bottom - loam;
  }
  tops = els.map((e) => e.offsetTop); spans = els.map((e) => e.offsetHeight - view.h);
  stage?.resize(); measureClapper(); placeScale(); layoutMethod(); remeasure(); redraw();
  // Where the words are in each chapter, inside its own window. The metal is fitted round them.
  for (const [id, qs] of Object.entries(WORDS)) {
    const hold = document.querySelector(`#${id} .hold`)!.getBoundingClientRect();
    words.set(id, qs.flatMap((q) => inkOf(`#${id} ${q}`).map((r) => ({ l: r.left - hold.left, t: r.top - hold.top, r: r.right - hold.left, b: r.bottom - hold.top }))));
  }
  caps.clear();
}
const WORDS: Record<string, string[]> = { 'drawing-room': ['h1', '.lede', '.hero-copy .shapes'], pour: ['.copy', '.thermo'], weather: ['.copy', '.years'], commission: ['.commission', 'footer'] };
const words = new Map<string, Box[]>(), caps = new Map<string, { s: number; axis: number }>();
let capsFor = bell.profile;
/** The largest scale, and the nearest axis, at which this bell keeps off this chapter's words. */
function cap(id: string, q: Pose): { s: number; axis: number } {
  if (capsFor !== bell.profile) { caps.clear(); capsFor = bell.profile; }
  let c = caps.get(id); if (c) return c;
  const boxes = id === 'drawing-room' && view.mobile ? [] : words.get(id) ?? [], want = q.size > 0 ? trueScale(q) : fitScale(q), p = bell.profile, hero = id === 'drawing-room';
  c = { s: want, axis: q.axis };
  if (boxes.length) {
    const away = hero || view.mobile ? 0 : q.axis > 0.5 ? 0.025 : -0.025; let top = 0;
    for (let k = 0; k <= 2 && (k === 0 || away); k++) {
      const axis = q.axis + away * k, s = keepClear(want, axis * view.w, (s) => q.lip * view.h + s * q.band * p.shoulderY * 0.866, boxes, q.stock > 0.5 && !(hero && !view.mobile), view.mobile ? 8 : 24, hero);
      if (s > top * 1.04) { top = s; c = { s, axis }; }
    }
  }
  caps.set(id, c); return c;
}
function poseOf(id: string, p: number): Pose {
  const q = chapter(id, p), c = cap(id, chapter(id, id === 'pour' ? 1 : 0));
  q.axis = c.axis; q.s = Math.min(q.size > 0 ? trueScale(q) : fitScale(q), c.s); return q;
}
const TOWER_SIDE = chapter('tower', 0).side;
const STILLS: Record<string, number[]> = { loam: [0.2, 0.62, 1], pour: [0.28, 0.56, 0.74, 1], weather: [0, 0.3, 0.62, 1] };
export interface Place { index: number; p: number; next: number }
function place(y: number): Place {
  let i = 0; while (i < els.length - 1 && y >= tops[i + 1]) i++;
  const p = spans[i] > 0 ? clamp((y - tops[i]) / spans[i]) : 0, next = i < els.length - 1 ? clamp((y - tops[i] - spans[i]) / view.h) : 0;
  if (!flags.reduced) return { index: i, p, next };
  // Reduced motion: each chapter is a few finished stills, and the scroll picks one.
  if (next > 0.5) return { index: i + 1, p: STILLS[CHAPTERS[i + 1]]?.[0] ?? 0, next: 0 };
  const s = STILLS[CHAPTERS[i]]; return { index: i, p: s ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : p, next: 0 };
}
function poseAt(at: Place): Pose {
  const a = poseOf(CHAPTERS[at.index], at.p);
  return at.next > 0 ? blend(a, poseOf(CHAPTERS[at.index + 1], 0), ease(at.next)) : a;
}

// ---- striking ----------------------------------------------------------------------------------------
let lastHit = 0;
function hit(velocity: number, side: number) { excite(velocity); lastHit = velocity; playStrike(bell.voice, velocity, undefined, side * 0.12); redraw(); }
export function strike(pull = 0.62, side = 1) {
  unlock();
  if (flags.reduced) { hit(strength(pull), side); return; }
  throwClapper(pull, side);
}
let settleTimer = 0;
function settle() { prepare(bell.voice, [2, 1]); clearTimeout(settleTimer); settleTimer = window.setTimeout(() => { prepare(bell.voice); const later = () => { if (ring.energy > 0.4 || dragging.key || clapper.held) settleTimer = window.setTimeout(later, 400); else stage?.settle(); }; later(); }, 260); }
/** While a handle is held and still for a moment, its sound is already being worked out. */
let ahead = 0; onBell(() => { if (dragging.key) { clearTimeout(ahead); ahead = window.setTimeout(() => prepare(bell.voice, [2, 1], undefined, 1), 110); } });

// ---- frame -------------------------------------------------------------------------------------------
let prev = 0, time = 0, scaleNow = 0, offFit = 1, fitted = bell.profile;
function apply(pose: Pose, dt: number) {
  view.axis = pose.axis * view.w; view.lip = pose.lip * view.h; view.eye = pose.eye;
  view.dist = pose.dist;
  const target = pose.s;
  // While a handle is held the scale is frozen, so the line stays under the pointer.
  // Let go, or change shape another way, and it is redrawn at a scale that fits; scrolling is never delayed.
  if (dragging.key) offFit = scaleNow / target;
  else {
    if (bell.profile !== fitted) { if (scaleNow) offFit = scaleNow / target; fitted = bell.profile; }
    offFit = dt === 0 || flags.reduced ? 1 : 1 + (offFit - 1) * Math.exp(-dt * 7); scaleNow = target * offFit;
  }
  view.scale = scaleNow; view.lip += scaleNow * (pose.center * bell.profile.height * 0.5 + pose.band * bell.profile.shoulderY * 0.866 + pose.hang * (bell.profile.height + 0.085 * stockSize()));
  if (pose.row > 0) view.axis = mix(view.axis, view.w / 2 - TOWER_SIDE * bell.profile.radius * (pose.row >= 1 ? scaleNow : poseOf('tower', 0).s), pose.row);
  view.cut = view.axis * pose.split; view.top = pose.top * view.h; view.foot = pose.foot * view.h;
}
// If frames run long, draw fewer pixels; if that does not help, the display is the limit, so put them back.
const pace = { ms: new Float32Array(60), n: 0, slow: 0, full: 0, before: 0, done: false };
function watch(ms: number) {
  if (!stage || pace.done) return;
  pace.ms[pace.n++] = ms; if (pace.n < 60) return;
  // Three frames in four, so one hitch never costs sharpness.
  pace.n = 0; const mid = pace.ms.sort()[45];
  if (pace.before) { if (mid > pace.before * 0.85) { stage.setDpr(pace.full); pace.done = true; } pace.before = 0; pace.slow = 0; return; }
  pace.slow = mid > 20 ? pace.slow + 1 : 0;
  if (pace.slow >= 1 && stage.dpr > 1) { pace.full ||= stage.dpr; pace.before = mid; stage.setDpr(Math.max(1, stage.dpr * 0.8)); }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  if (document.hidden) { prev = now; return; }
  if (now - prev > 0) watch(now - prev);
  const dt = flags.freeze !== null ? 0 : Math.min(0.05, (now - prev) / 1000 || 0); prev = now; time += dt;
  draw(dt);
}
/** Turned a little out of the dark between the windows, so short words sit in the light. */
const SHINE = 0;
let spin = 0, yNow = -1, drift = 0;
const holds = els.map((e) => e.querySelector<HTMLElement>('.hold')!), shownWords = els.map(() => true);
/** On the last page the bell turns to show the word being cut, or drifts slowly along a long one. */
function turn(on: number, dt: number, split: number) {
  const w = stage?.words; let to = 0;
  if (w) w.fit = gift.k > 0 ? mix(1, reading().fit, ease(gift.k)) : 1;
  if (w && gift.k > 0.02) { // still and centred if the line fits; if not, from the first word to the last, once it has been held
    const { free, rate } = reading(); drift += dt; to = flags.reduced ? 0 : -free * Math.cos(Math.max(0, drift - HOLD) * rate);
  } else if (w && on > 0.3) {
    const arc = w.span(bell.profile) * Math.PI * 2, free = Math.max(0, arc / 2 - 0.55), idle = (performance.now() - typing.last) / 1000;
    if (typing.focus && idle < 1.1) { to = (typing.caret - 0.5) * arc; to = Math.max(-arc / 2 + Math.min(arc / 2, 0.75), to - 0.45); drift = 0; } // the word being typed at the right, the ones before it in view
    else if (flags.reduced) to = typing.focus ? (typing.caret - 0.5) * arc : -free;
    else { drift += dt; to = -free * Math.cos(Math.max(0, drift - 0.9) * Math.min(0.5, 0.2 / Math.max(0.2, free))); } // from the first word to the last, and back
    to += SHINE;
  }
  else if (w) to = -w.span(bell.profile) * Math.PI * split; // cut in half, the words start at the cut
  spin = dt === 0 || flags.reduced ? -to : -to + (spin + to) * Math.exp(-dt * 3.2);
  return spin;
}
/** A bell that somebody sent. It opens close on their words; ringing it, or scrolling, lets the camera back into the drawing. */
const gift = { on: flags.sent && window.scrollY < 40, k: flags.sent && window.scrollY < 40 ? 1 : 0, leave: 0 };
function giftPose(): Pose {
  const q = { ...poseOf('commission', 0), axis: 0.5, lip: view.low ? 0.32 : view.mobile ? 0.4 : 0.37, dims: 0, sheet: 0, size: 0 }, p = bell.profile, y = p.shoulderY * 0.866;
  q.s = Math.min((view.w * (view.mobile ? 0.47 : 0.3)) / p.outerAt(y), (view.h * (view.mobile ? 0.3 : 0.42)) / (p.height - y + p.radius * 0.1)); return q;
}
/** The widest arc of words that reads at once from the front, and how small the letters may go to stay inside it. */
const FACE = 2.0, SMALL = 0.7, HOLD = 3.6;
/** How large the letters are for the close view, how far the bell must still turn to show them all, and how fast. */
function reading() { const arc = (stage?.words.span(bell.profile, 1) ?? 0) * Math.PI * 2, fit = clamp(FACE / Math.max(0.01, arc), SMALL, 1), free = Math.max(0, (arc * fit - FACE) / 2); return { fit, free, rate: Math.min(0.6, 0.3 / Math.max(0.01, free)) }; }
function openGift(ring: boolean) {
  if (!gift.on) return; if (!ring) { gift.leave = 0.001; return; }
  // Rung: stay for the sound, and until the last word has come round. It can be rung again meanwhile.
  strike(0.8); const { free, rate } = reading(); gift.leave = Math.max(3.4, free > 0 ? HOLD + Math.PI / rate + 0.6 - drift : 0);
}
if (gift.on) {
  const note = noteOf(bell.strike); $('.gift-bell').textContent = `It sounds ${/^[AEF]/.test(note.name) ? 'an' : 'a'} ${note.name} and weighs ${kg(bell.weight)}.`;
  root.classList.toggle('worded', !!bell.text); root.classList.toggle('plain', !bell.text); document.title = 'A bell for you, from Hum & Tierce';
  $('.gift .big').addEventListener('click', () => openGift(true)); $('.gift .see').addEventListener('click', () => openGift(false));
  for (const t of ['wheel', 'touchmove']) addEventListener(t, () => openGift(false), { passive: true, once: true });
} else root.classList.remove('sent');
/** The opening: the line is drawn from the lip up and the bronze rises beside it, then the parts are named,
 *  then the clapper gives one small silent swing. Any touch, key or scroll skips to the end. */
const intro = { t: flags.reduced || flags.freeze !== null || window.scrollY > 40 ? 99 : 0, swung: flags.reduced || flags.freeze !== null };
for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(t, () => { intro.t = Math.max(intro.t, 1.9); intro.swung = true; }, { passive: true });
function draw(dt: number) {
  // The metal follows the wheel with a little weight; the words scroll natively.
  const y = window.scrollY; yNow = yNow < 0 || dt === 0 || flags.reduced || Math.abs(y - yNow) > view.h * 3 ? y : y + (yNow - y) * Math.exp(-dt * 13);
  if (Math.abs(y - yNow) < 0.3) yNow = y;
  els.forEach((_, i) => {
    // The scroll only decides whether a chapter's words are out. Coming and going is a short transition that always finishes.
    const out = i < els.length - 1 && !flags.reduced ? (y - tops[i] - spans[i]) / view.h : 0, come = i && !flags.reduced ? (y - tops[i]) / view.h + 1 : 1;
    const on = out < 0.07 && come > (CHAPTERS[i] === 'tuning' ? 0.985 : 0.86) && !(gift.k > 0.1 && i === 0);
    if (on !== shownWords[i]) { shownWords[i] = on; holds[i].classList.toggle('out', !on); }
  });
  if (gift.on && y > 30) openGift(false); // by key, scrollbar or tab as well as by wheel
  if (gift.on && gift.leave > 0 && (gift.leave -= dt) <= 0) { gift.on = false; root.classList.add('opening'); }
  if (!gift.on && gift.k > 0) { gift.k = flags.reduced || y > view.h ? 0 : Math.max(0, gift.k - dt / 1.7); if (gift.k === 0) root.classList.remove('sent', 'opening'); }
  const at = place(yNow), hero = at.index === 0; let pose = poseAt(at); here = at;
  if (gift.k > 0 && hero) pose = blend(pose, giftPose(), ease(gift.k)); const id = CHAPTERS[at.index], p = at.p;
  const near = at.next > 0.5 ? at.index + 1 : at.index;
  stepClapper(dt, hit); stepRing(dt, flags.reduced);
  apply(pose, dt);
  root.style.setProperty('--axis', view.axis.toFixed(1) + 'px'); root.style.setProperty('--cut', view.cut.toFixed(1) + 'px'); root.style.setProperty('--lip', view.lip.toFixed(1) + 'px');
  frameNav(near, at.next > 0.5 ? 0 : p); frameSteps(CHAPTERS[near], near === at.index ? p : 0);
  if (id === 'pour') { const c = chapter('pour', p); frameThermo(c.heat, c.fill, c.flow); } else if (CHAPTERS[near] === 'pour') frameThermo(1, 0, 0);
  if (CHAPTERS[near] === 'weather') frameYears(id === 'weather' ? p : 0);
  frameStrings(pose.turned > 0.6, time);
  frameTower(pose.tower > 0.55, dt);
  if (pose.tower > 0.98) { const R = bell.profile.radius * view.scale; let x = view.axis; const xs = [0, 0, 0, 0, 0, x]; for (let i = 4; i >= 0; i--) { x -= (PIT / 2) * R * (1 / RATIO[i + 1] + 1 / RATIO[i]); xs[i] = x; } frameNumbers(xs); }
  pose.spin = turn(id === 'commission' || gift.k > 0.02 ? 1 : id === 'weather' ? ease(at.next) : 0, dt, pose.split);
  pose.clap = smooth(0.6, 1, pose.clap);
  if (intro.t < 90) { intro.t += gift.k > 0.02 ? 0 : dt; if (!intro.swung && intro.t > 2.1) { intro.swung = true; if (near === 0) nudge(); } }
  const drawn = ease(intro.t / 1.35), named = clamp((intro.t - 1.15) / 0.55);
  if (id === 'drawing-room') {
    const want = at.next < 0.06 && gift.k < 0.02 ? 1 : 0; dimsNow = dt === 0 || flags.reduced ? want : clamp(dimsNow + (want ? dt : -dt) / 0.22);
    pose.dims = dimsNow * named; // dimensions go before the bell moves far
    if (drawn < 1 && !flags.sent) { pose.fill = Math.min(pose.fill, drawn * 1.002); pose.shadow *= drawn; } pose.clap *= named;
    if (pose.dims !== handlesSeen) { handlesSeen = pose.dims; $<HTMLElement>('.handles').style.opacity = String(pose.dims); $<HTMLElement>('.handles').style.visibility = dimsNow < 0.02 ? 'hidden' : 'visible'; }
    frameClapName();
  }
  heroShift = clamp(y - tops[0] - spans[0], 0, view.h);
  $<HTMLElement>('.handles').style.transform = `translateY(${heroShift.toFixed(1)}px)`;
  drawFrame({ drawn, sheet: pose.sheet, dims: pose.dims, wall: pose.wall, section: pose.section, core: pose.core, cope: pose.cope, down: pose.down, up: pose.mould });
  if (near === 0) frameScale();
  grip(pose);
  if (stage) stage.render(pose, { time, angles, still: flags.reduced });
  flat?.render(pose, angles);
}

// ---- clapper by hand -----------------------------------------------------------------------------------
let heroShift = 0, handlesSeen = -1, dimsNow = 1;
const gripEl = $<HTMLButtonElement>('.clapper-grip');
function grip(pose: Pose) {
  const c = clapper, L = c.length + c.tail * 0.55;
  gripEl.style.transform = `translate(${(view.axis + Math.sin(c.angle) * L * view.scale).toFixed(1)}px, ${(view.lip - (c.pivotY - Math.cos(c.angle) * L) * view.scale + heroShift).toFixed(1)}px)`;
  gripEl.style.visibility = pose.dims > 0.5 ? 'visible' : 'hidden';
}
{
  let from: { x: number; a: number; moved: boolean } | null = null;
  gripEl.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); gripEl.setPointerCapture(e.pointerId); from = { x: e.clientX, a: clapper.angle, moved: false }; clapper.held = true; gripEl.classList.add('held'); });
  gripEl.addEventListener('pointermove', (e) => {
    if (!from) return;
    const L = (clapper.length + clapper.tail * 0.55) * view.scale, dx = e.clientX - from.x;
    if (Math.abs(dx) > 1) from.moved = true; if (!from.moved) return;
    clapper.angle = clamp(Math.asin(clamp(Math.sin(from.a) + dx / L, -1, 1)), -clapper.max * 0.97, clapper.max * 0.97); redraw();
  });
  const up = () => {
    if (!from) return; const f = from; from = null; gripEl.classList.remove('held'); unlock();
    const a = clapper.angle, pull = Math.abs(a) / clapper.max;
    // A click asks for an ordinary stroke. Anything pulled, however little, rings exactly as hard as it was pulled.
    if (!f.moved) { clapper.held = false; strike(0.55); }
    else if (flags.reduced) { clapper.held = false; clapper.angle = 0; hit(strength(pull), -Math.sign(a) || 1); }
    else throwClapper(pull, -Math.sign(a) || 1);
  };
  gripEl.addEventListener('pointerup', up); gripEl.addEventListener('pointercancel', () => { from = null; clapper.held = false; gripEl.classList.remove('held'); });
  gripEl.addEventListener('click', (e) => { if (e.detail === 0) strike(0.7); });
}
for (const b of document.querySelectorAll<HTMLButtonElement>('.strike')) b.addEventListener('click', () => strike(0.62));
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey) return;
  const t = e.target as HTMLElement;
  if (t.closest('input, button, a, textarea, select') || (window.scrollY > view.h * 0.75 && !t.closest('.handle'))) return;
  e.preventDefault(); if (gift.on) openGift(true); else strike(e.shiftKey ? 1 : 0.62);
});
// The first gesture anywhere warms up the sound, so the first strike is on time.
for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, () => { unlock(); }, { once: true, capture: true });

// ---- start ---------------------------------------------------------------------------------------------
buildHandles($('.handles'), settle);
initPanel(settle);
initStrings(); initTower(); initCommission();
const frameNav = initNav(els);
onBell(() => measureClapper());
addEventListener('resize', () => {
  const w = view.w, h = view.h, was = here; layout();
  // A phone's address bar sliding away is not a new window. Anything else is, and the reader keeps their place in it.
  if (w === view.w && Math.abs(h - view.h) < 140) return;
  const to = tops[was.index] + was.p * spans[was.index] + was.next * view.h; window.scrollTo({ top: to, behavior: 'instant' }); yNow = to;
});
// A lost context leaves the drawing working; the metal comes back when the browser gives it back.
$('canvas#live, #flat').addEventListener('webglcontextlost', (e) => e.preventDefault());
layout();
void document.fonts.ready.then(async () => {
  await Promise.all([document.fonts.load('400 40px "Grenze Gotisch Variable"'), document.fonts.load('400 20px Grenze')]).catch(() => {});
  if (stage) { try { await stage.load(); stage.warm([['drawing-room', 0], ['loam', 0.2], ['loam', 0.6], ['pour', 0.3], ['pour', 0.7], ['tuning', 0], ['tower', 0], ['weather', 0.6], ['commission', 0]].map(([id, p]) => poseOf(id as string, p as number)), { time: 0, angles, still: false }); } catch (e) { console.warn('parts missing', e); } }
  layout();
  prepare(bell.voice);
  if (flags.freeze !== null) { excite(0.8); for (let t = 0; t < flags.freeze; t += 1 / 60) stepRing(1 / 60, false); time = flags.freeze; }
  requestAnimationFrame((n) => { prev = n; frame(n); requestAnimationFrame(() => { (window as unknown as { __ready: boolean }).__ready = true; }); });
});
Object.assign(window, { __bell: { strike, clapper, setBell, ring, view, get bell() { return bell; }, stage, get lastHit() { return lastHit; }, get sounding() { return audioRunning(); }, audit: () => import('./audit.ts').then((m) => m.audit()) } });
