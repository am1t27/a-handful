import './style.css';
import { BLANK, COVER, SPREADS } from './data.ts';
import { PICTO } from './picto.ts';
import { steps, svg, type Paper } from './template.ts';
import { Sound } from './sound.ts';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const q = new URLSearchParams(location.search), clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const IDS = ['cover', ...SPREADS.map((s) => s.id), 'blank', 'print'], NAMES = ['Cover', ...SPREADS.map((s) => s.name), 'A blank page', 'Print one'];
const TABLES = [COVER.table, ...SPREADS.map((s) => s.table), BLANK.table, '#b93a26'];
const INKS = ['#fff4ea', ...SPREADS.map((s) => (s.text === 'light' ? '#fff4ea' : s.ink)), '#33245c', '#fff4ea'];
for (const i of [3, 4, 5, 6]) INKS[i] = ['#2b0f0c', '#170a18', '#0c2620', '#22143f'][i - 3];

const HINTS = [
  'Press and hold the book, or drag the page across. It will not stay up by itself.',
  'Hold it open for as long as you like. It has nowhere to be.',
  'Hold. It takes a moment to get all of it up.',
  'Hold the page. The two halves only meet when it is flat.',
  'Hold, and the capsules arrive when they are ready.',
];
// ---- words ---------------------------------------------------------------------------------------
$('#spreads').outerHTML = SPREADS.map((s, i) => `
<article class="leaf" id="${s.id}" data-spread="${i + 1}" data-words="${s.words}" aria-labelledby="t${i + 1}">
  <div class="note">
    <h2 id="t${i + 1}">${s.name}</h2>
    <p class="where">${s.where}</p>
    <div class="says"><p class="hint">${HINTS[i]}</p><p class="was">${s.was}</p><p class="lost">${s.lost}</p></div>
    <div class="ctl">
      <button type="button" class="hold"><span><b>Hold to open</b><b>Let go and it falls</b><b>Let it fall</b></span></button>
      <button type="button" class="keep" aria-pressed="false"><i></i>Keep it open</button>
    </div>
  </div>
</article>`).join('');
const leaves = IDS.map((id) => document.getElementById(id)!), notes = leaves.map((l) => $<HTMLElement>('.note', l));
const tabs = $<HTMLElement>('.tabs');
const PIC = [...PICTO, [[[-0.7, 0], [-0.7, 1], [0.1, 1.2], [0.1, 0.35], [0.9, 0.1], [0.1, -0.1]]]], TABS = [...SPREADS.map((s) => s.table), BLANK.table, '#f3f1eb'], MARK = [...SPREADS.map((s) => (s.text === 'light' ? s.stock : s.ink)), BLANK.ink, '#173f37'];
tabs.innerHTML = IDS.slice(1).map((id, i) => `<a href="#${id}" style="--c:${TABS[i]}"><svg viewBox="-1.1 -1.55 2.2 1.7" aria-hidden="true"><path fill="${MARK[i]}" d="${PIC[i].map((r) => 'M' + r.map(([x, y]) => `${(+x).toFixed(2)} ${(-y).toFixed(2)}`).join('L') + 'Z').join('')}"/></svg><span>${NAMES[i + 1]}</span></a>`).join('');
const tabLinks = [...tabs.children] as HTMLAnchorElement[];

// ---- the printable --------------------------------------------------------------------------------
let paper: Paper = 'a4', url = '', back = false;
function setPaper(p: Paper) {
  $('.how ol').innerHTML = steps(back).map((s) => `<li>${s}</li>`).join('');
  paper = p; const s = svg(p, back);
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
  const a = $<HTMLAnchorElement>('#save'); a.href = url; a.download = `nakagin-pop-up-${p}${back ? '-back' : ''}.svg`;
  $('#sheet').innerHTML = s;
  let st = document.getElementById('pagesize'); if (!st) { st = document.createElement('style'); st.id = 'pagesize'; document.head.append(st); }
  st.textContent = `@media print{@page{size:${p === 'a4' ? 'A4' : 'letter'} portrait;margin:0}}`;
}
setPaper('a4');
$('#back').addEventListener('change', (e) => { back = (e.target as HTMLInputElement).checked; setPaper(paper); });
$('#printit').addEventListener('click', () => print());

// ---- state ----------------------------------------------------------------------------------------
const sound = new Sound();
const S = {
  pos: 0, at: 0, /** 0 ajar, 1 flat open */ p: 0, v: 0, want: false, keep: false, drag: null as null | { x: number; p: number }, bounce: 0, bv: 0,
  fold: 0, foldWant: null as number | null, word: '', pressed: 1, lampX: 0, lampY: 0, mx: 0, my: 0, stood: false, intro: 0, /** screens scrolled past the last page's top */ over: 0,
  /** how far the capsules have let go */ strip: 0, /** a catch in the fall: seconds left, and the next one to come */ hang: 0, caught: 0, falling: false, wait: 0, night: false,
};
/** Slow to build: a lean, a push, a settle. */
export const rise = (x: number) => { x = clamp(x); const s = x * x * x * (x * (x * 6 - 15) + 10); return s * 0.72 + (1 - Math.cos(x * Math.PI)) * 0.14; };

let tops: number[] = [];
// One screen, as the layout sees it (svh), which does not change when a phone's address bar slides away.
let screenful = 1;
const measure = () => { tops = leaves.map((l) => l.offsetTop); screenful = parseFloat(getComputedStyle(notes[0]).height); };
const dwellOf = (i: number) => Math.max(0, tops[i + 1] - tops[i] - screenful); // the page rests, then turns
/** Where the reader is, in terms that survive a new layout: page, how far through its rest, how far through its turn. */
const place = { i: 0, rest: 0, turn: 0, over: 0 };
function scrollPos() {
  const y = scrollY;
  for (let i = tops.length - 1; i >= 0; i--) if (y >= tops[i] - 1) {
    place.i = i; place.rest = place.turn = 0; place.over = Math.max(0, y - tops[i]) / screenful;
    if (i === tops.length - 1) return i;
    const end = tops[i + 1], dwell = dwellOf(i);
    place.rest = clamp((y - tops[i]) / Math.max(1, dwell)); place.turn = clamp((y - tops[i] - dwell) / (end - tops[i] - dwell));
    return i + place.turn;
  }
  return 0;
}
let scrolled = 0;
/** Where the book should be for a given scroll: right there while it moves, on a whole page 200 ms after it stops. */
const bookmark = (raw: number) => (reduce.matches || performance.now() - scrolled > 200 ? Math.round(raw) : raw);
function theme(i: number) {
  if (S.at !== i && S.stood) { leaves[S.at].dataset.says = 'lost'; S.stood = false; } // turning the page is also letting go
  // The card is shut by the time the page has turned half way, so the next one starts from nothing: not half open, not in the dark.
  if (S.at !== i) { S.p = S.v = S.strip = S.hang = S.bounce = S.bv = 0; S.falling = false; }
  S.at = i; if (document.body.dataset.at === String(i)) return; const r = document.documentElement.style;
  r.setProperty('--ink', INKS[i]); r.setProperty('--table', TABLES[i]); document.body.dataset.at = String(i);
  $<HTMLMetaElement>('meta[name=theme-color]').content = TABLES[i];
  tabLinks.forEach((a, k) => { a.style.setProperty('--up', k + 1 === i ? '1' : '0'); k + 1 === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
}
const isSpread = () => S.at >= 1 && S.at <= 5, settled = () => Math.abs(S.pos - S.at) < 0.1;

// ---- holding --------------------------------------------------------------------------------------
function hold(on: boolean, button = false) {
  // Kept open, there is nothing to hold: pressing lets it go instead.
  if (on && S.keep) { if (button && isSpread() && settled()) setKeep(false); return; }
  if (on && !(isSpread() && settled())) return;
  if (S.want === on) return;
  S.want = on; document.body.classList.toggle('held', on);
  if (!on) S.drag = null;
  wake();
}
function setKeep(on: boolean) { S.keep = on; document.querySelectorAll('.keep').forEach((b) => b.setAttribute('aria-pressed', String(on))); wake(); }
document.querySelectorAll<HTMLButtonElement>('.keep').forEach((b) => b.addEventListener('click', () => setKeep(!S.keep)));
document.querySelectorAll<HTMLButtonElement>('.hold').forEach((b) => {
  b.addEventListener('pointerdown', (e) => { if (e.button === 0) { try { b.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } hold(true, true); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(t, () => hold(false));
  b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hold(true, true); } });
  b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(false); } });
});
// Anywhere on the table: press and hold, or drag the page's edge across. A finger has to rest first, and the
// moment it travels up or down the browser takes it back as a scroll (touch-action: pan-y).
let press: { id: number; x: number; y: number; touch: boolean; timer: number } | null = null;
const free = (t: EventTarget | null) => t instanceof Element && !t.closest('a,button,input,label,summary,form,fieldset,h1,h2,p,ol');
addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !free(e.target) || !isSpread()) return;
  const touch = e.pointerType !== 'mouse';
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, touch, timer: window.setTimeout(() => { if (press) hold(true); }, touch ? 170 : 40) };
});
addEventListener('pointermove', (e) => {
  S.mx = e.clientX / innerWidth - 0.5; S.my = e.clientY / innerHeight - 0.5; wake();
  if (!press || e.pointerId !== press.id) return;
  const dx = e.clientX - press.x, dy = e.clientY - press.y;
  if (press.touch && !S.want && Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { letGo(); return; }
  if (!S.drag && Math.abs(dx) > 16 && S.p < 0.55 && dx < 0) { clearTimeout(press.timer); hold(true); if (S.want) S.drag = { x: e.clientX, p: S.p }; }
  if (S.drag && S.want) { const t = S.drag.p + (S.drag.x - e.clientX) / Math.max(220, innerWidth * 0.36); if (t >= 1) S.drag = null; else S.v = clamp(t); }
});
function letGo() { if (press) { clearTimeout(press.timer); press = null; } hold(false); }
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); sound.hush(); } else wake(); });
addEventListener('contextmenu', (e) => { if (press?.touch || S.want) e.preventDefault(); });
addEventListener('dragstart', (e) => { if (S.want) e.preventDefault(); });

$('#sound').addEventListener('click', (e) => { sound.set(!sound.on); const b = e.currentTarget as HTMLElement; b.setAttribute('aria-pressed', String(sound.on)); b.textContent = sound.on ? 'Sound is on' : 'Sound is off'; });

// ---- the blank page and the sheet -------------------------------------------------------------------
const word = $<HTMLInputElement>('#word'), slider = $<HTMLInputElement>('#fold');
let onWord = (_: string) => {}, onPaper = (_: Paper) => {};
const fit = () => { word.style.fontSize = word.value.length > 15 ? `${(15 / word.value.length) * 1.35 + 0.12}rem` : ''; };
word.addEventListener('input', () => { fit(); S.word = word.value; S.pressed = 0.45; onWord(S.word); wake(); });
$('#miss').addEventListener('submit', (e) => {
  e.preventDefault(); S.word = word.value.trim(); onWord(S.word); S.pressed = 0; wake(); word.blur();
  $('#missnote').textContent = S.word ? `Pressed. ${S.word} is in the book now, and it will not stand up.` : 'The page is still blank.';
  if (S.word) sound.slap(0.5);
});
const setFold = (v: number) => { S.fold = v; slider.value = String(Math.round(v * 90)); slider.setAttribute('aria-valuetext', v < 0.02 ? 'Flat' : v > 0.98 ? 'Standing at a right angle' : `${Math.round(v * 90)} degrees`); };
slider.addEventListener('input', () => { S.foldWant = null; setFold(Number(slider.value) / 90); wake(); });
document.querySelectorAll<HTMLInputElement>('input[name=paper]').forEach((r) => r.addEventListener('change', () => { setPaper(r.value as Paper); onPaper(paper); wake(); }));

// ---- going places ----------------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null; if (!a || a.id === 'save') return;
  const i = IDS.indexOf(a.hash.slice(1)); if (i < 0) return;
  e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); glide(i, e.detail === 0);
});
addEventListener('popstate', () => { const i = Math.max(0, IDS.indexOf(location.hash.slice(1))); glide(i, false); });
let gliding = 0;
function glide(i: number, keyboard: boolean) {
  const from = scrollY, to = i ? tops[i] : 0, far = Math.abs(i - S.pos), t0 = performance.now(), ms = Math.min(3200, 900 + far * 420), run = ++gliding;
  const land = () => { if (keyboard) { const h = $<HTMLElement>('h1,h2', leaves[i]); h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  if (reduce.matches || !ms) { scrollTo(0, to); land(); return; }
  const stop = () => { gliding++; };
  addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchstart', stop, { once: true, passive: true });
  const step = (n: number) => { if (run !== gliding) return; const t = clamp((n - t0) / ms), e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; scrollTo(0, from + (to - from) * e); if (t < 1) requestAnimationFrame(step); else land(); };
  requestAnimationFrame(step);
}

// ---- the loop ---------------------------------------------------------------------------------------
let asleep = false, last = 0, draw: (dt: number) => boolean = () => false;
function wake() { if (asleep) { asleep = false; last = performance.now(); requestAnimationFrame(tick); } }

function advance(dt: number) {
  const raw = scrollPos(), jump = reduce.matches;
  // The book follows the scroll while it moves, and settles on the nearer spread once it stops. The scrollbar is left alone.
  const goal = bookmark(raw), settling = goal !== raw;
  S.pos = jump ? goal : goal + (S.pos - goal) * Math.exp(-dt * (settling ? 6.5 : 14));
  if (Math.abs(S.pos - goal) < (settling ? 0.002 : 0.0004)) S.pos = goal;
  // The last page is taller than the window, so it scrolls; until then it waits in place like the others.
  const wait = scrollY < tops[7] ? scrollY - tops[7] : 0; if (S.wait !== wait) { S.wait = wait; notes[7].style.transform = wait ? `translateY(${wait}px)` : ''; }
  S.over = Math.max(0, scrollY - tops[7]) / innerHeight; document.body.classList.toggle('over', S.over > 0.02);
  theme(Math.round(S.pos));
  const at = S.at, up = isSpread() && settled() && (S.want || S.keep) || at === 6;
  const before = S.p, F = SPREADS[at - 1]?.fall;
  if (!settled() && at !== 6) { if (S.want) letGo(); }
  if (jump) { S.p = up ? 1 : 0; S.v = 0; }
  else if (S.drag && S.want) { S.p += (S.v - S.p) * (1 - Math.exp(-dt * 14)); }
  else if (up) { S.v = 0; S.falling = false; S.hang = 0; S.strip = Math.max(0, S.strip - dt * 3.4); S.p = Math.min(1, S.p + dt / (F ? F.up : 1.1)); }
  else if (S.p > 0) {
    // Each building comes down in its own way (see Fall in data.ts).
    const f = F ?? { up: 1, pull: 9.6, lean: 1, air: 0, catches: [], strip: 0, bare: 0, back: 3, slap: 1 };
    if (!S.falling) { S.falling = true; S.v = 0; S.caught = f.catches.filter((c) => c >= S.p).length; }
    if (f.strip && settled() && S.p > 0.8 && S.strip < 1) { S.strip = Math.min(1, S.strip + dt / f.strip); S.v = 0; if (S.strip === 1) S.hang = f.bare; }
    else if (S.hang > 0) S.hang -= dt;
    else {
      S.v -= (f.pull * (f.lean + (1 - f.lean) * Math.min(1, (1 - S.p) * 3)) + f.air * S.v) * dt; S.p += S.v * dt;
      if (S.caught < f.catches.length && S.p <= f.catches[S.caught]) { S.p = f.catches[S.caught++]; S.v = 0; S.hang = 0.11; sound.slap(0.3); }
    }
    if (S.p <= 0) { S.bv = Math.min(3, -S.v * 0.42 * f.slap); S.p = 0; S.v = 0; S.falling = false; sound.slap(clamp(S.bv / 1.6)); }
  }
  else if (S.strip > 0) S.strip = Math.max(0, S.strip - dt * (F?.back ?? 3));
  // The slap: the board springs once on the stack under it.
  if (S.bounce !== 0 || S.bv !== 0) { S.bv += (-520 * S.bounce - 17 * S.bv) * dt; S.bounce += S.bv * dt; if (Math.abs(S.bounce) < 1e-4 && Math.abs(S.bv) < 1e-2) S.bounce = S.bv = 0; }
  if (isSpread()) {
    const leaf = leaves[at], says = leaf.dataset.says ?? '';
    if (S.p > 0.42 && up) S.stood = true;
    // The hint stays until the building is half up, then what it was.
    if (up && S.p > (at <= 2 && innerWidth < innerHeight ? 0.8 : 0.5) && says !== 'was') leaf.dataset.says = 'was';
    // Letting go clears the words at once. The date of loss lands with the building.
    else if (!up && S.stood) { if (S.p <= 0) { S.stood = false; leaf.dataset.says = 'lost'; } else if (says !== 'falling') leaf.dataset.says = 'falling'; }
    const b = $<HTMLElement>('.hold', leaf); b.classList.toggle('on', S.want); b.classList.toggle('kept', S.keep && !S.want); b.style.setProperty('--p', S.p.toFixed(3));
  } else S.stood = false;
  if (S.intro < 1) S.intro = jump ? 1 : Math.min(1, S.intro + dt / 1.9);
  const lr = 1 - Math.exp(-dt * 5); S.lampX += (S.mx - S.lampX) * lr; S.lampY += (S.my - S.lampY) * lr;
  if (Math.abs(S.mx - S.lampX) + Math.abs(S.my - S.lampY) < 0.0012) { S.lampX = S.mx; S.lampY = S.my; }
  if (S.pressed < 1) S.pressed = jump ? 1 : Math.min(1, S.pressed + dt * 1.9);
  if (at === 7 && S.pos > 6.9 && S.foldWant === null && !slider.dataset.shown) { slider.dataset.shown = '1'; S.foldWant = 1; }
  if (S.foldWant !== null) { const d = S.foldWant - S.fold; setFold(jump || Math.abs(d) < 0.004 ? S.foldWant : S.fold + Math.sign(d) * Math.min(Math.abs(d), dt * 0.42 * (0.35 + 1.3 * Math.sin(Math.PI * clamp(S.fold, 0.04, 0.96))))); if (S.fold === S.foldWant) S.foldWant = null; }
  // Words are either there or not, and they stay put; the change itself is timed in CSS.
  notes.forEach((n, i) => { const d = Math.abs(S.pos - i), on = n.classList.contains('on'); if (on ? d > 0.13 : d < 0.1) n.classList.toggle('on', !on); });
  document.body.classList.toggle('grab', isSpread() && settled());
  sound.move(((S.p - before) / Math.max(dt, 1e-3)) * 2.7, S.p);
}
function tick(now: number) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  if (document.hidden) { asleep = true; return; }
  advance(dt);
  // Sleep only when nothing is left to do: the page has caught up with the scroll, and every fall, fold and press is over.
  const up = (isSpread() && settled() && (S.want || S.keep)) || S.at === 6;
  const rest = S.pos === Math.round(scrollPos()) && (up ? S.p === 1 || !!S.drag : S.p === 0) && S.bounce === 0 && S.strip === 0 && S.foldWant === null && S.pressed >= 1 && S.intro >= 1;
  if (!draw(dt) && rest) { asleep = true; sound.hush(); return; }
  requestAnimationFrame(tick);
}
addEventListener('scroll', () => { scrolled = performance.now(); wake(); }, { passive: true });
addEventListener('resize', () => {
  // Same page, same point in its turn, whatever shape the window is now. A held building stays held.
  const p = { ...place }; measure();
  const end = tops[p.i + 1], dwell = p.i < tops.length - 1 ? dwellOf(p.i) : 0;
  scrollTo(0, p.i === tops.length - 1 ? tops[p.i] + p.over * screenful : p.turn > 0 ? tops[p.i] + dwell + p.turn * (end - tops[p.i] - dwell) : tops[p.i] + p.rest * dwell);
  S.pos = Math.round(scrollPos()); scrolled = 0; wake();
});

// ---- start --------------------------------------------------------------------------------------------
const canvas = $<HTMLCanvasElement>('#table');
function gl() { if (q.has('nogl')) return false; try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

async function start() {
  await Promise.all(['400 40px "Dela Gothic One"', '500 40px "Familjen Grotesk Variable"', '600 40px "Familjen Grotesk Variable"', '700 40px "Familjen Grotesk Variable"'].map((f) => document.fonts.load(f))).catch(() => {});
  history.scrollRestoration = 'manual';
  document.body.classList.add(gl() ? 'gl' : 'nogl');
  measure();
  const here = IDS.indexOf(location.hash.slice(1)); if (here > 0) scrollTo(0, tops[here]);
  S.pos = Math.round(scrollPos()); theme(S.pos);
  if (S.pos > 0.5) S.intro = 1;
  if (document.body.classList.contains('gl')) {
    try { const { room } = await import('./room.ts'); const r = room(canvas, S, { reduce: () => reduce.matches, tabs: tabLinks, theme, wake, night: (on: boolean) => { if (document.body.classList.toggle('night', on) !== S.night) { S.night = on; document.documentElement.style.setProperty('--ink', on ? '#fff4ea' : INKS[S.at]); document.documentElement.style.setProperty('--table', on ? '#5a2405' : TABLES[S.at]); } }, header: [...document.querySelectorAll<HTMLElement>('header a, header button')], inks: INKS }); draw = r.draw; onWord = r.word; onPaper = r.paper; if (r.hold(q)) return; }
    catch (e) { console.warn('Falling back to stills:', e); document.body.classList.replace('gl', 'nogl'); }
  }
  if (document.body.classList.contains('nogl')) { const { stills } = await import('./stills.ts'); draw = stills($('#stills'), S); onWord = (w) => { $('#pressed').textContent = w; }; }
  last = performance.now(); requestAnimationFrame(tick);
  requestAnimationFrame(() => requestAnimationFrame(() => { (window as unknown as { __ready: boolean }).__ready = true; }));
}
void start();
