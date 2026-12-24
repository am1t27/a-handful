import { loadFace, clamp, noise, openArea, type Scene, type Box } from './scene';
import { PLATES } from './book';
import { INKS } from './inks';
import { FORCES, wght, wdth } from './data';
import { breath, step, quiet, gustAt, snap, newSnap } from './wind';
import { startMic, stopMic, micOn, readMic, setSound, soundOn, blowSound } from './audio';
import { drawPoster } from './poster';
import { layoutOverprint, printBarbs, printWords, printForce, type Word } from './overprint';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll(s)] as unknown as T[];
const q = new URLSearchParams(location.search);
const freeze = q.has('freeze') ? Number(q.get('freeze')) : null;
const calmer = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');

const cv = $<HTMLCanvasElement>('#sheet'), c = cv.getContext('2d', { alpha: false })!;
// When the browser bounces past the end, whatever stands still behind the last page shows for a moment.
// So the sheet hides once that page covers it, and from force 7 on the page's own background is already its indigo.
let covered = false;
const under = (n: number) => (n >= 7 ? '#17124f' : INKS[Math.max(0, n)][0]);
const secs = $$('.plate'), stages = secs.map((s) => s.querySelector<HTMLElement>('.stage')!), colophon = $('#colophon');
const LAST = 13;

// --- layout: thirteen forces and the eye laid end to end along the scrollbar ---
let W = 0, H = 0, low = false, mini = false, open = false, ratio = 1, quality = 1, dirty = true;
const U: number[] = [], T: number[] = [], start: number[] = [], rest: number[] = [];
const caps: Box[] = secs.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));
interface Tint { el: HTMLElement; x: number; y: number; n: number }
const tints: Tint[] = [...$$('.tint'), ...$$('.rail li')].map((el) => ({ el, x: 0, y: 0, n: -1 }));
const railItems = $$('.rail li'), railSvg = $$<SVGElement>('.rail svg'), railLink = $$('.rail a');

function layout() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;height:100lvh;width:0;visibility:hidden';
  document.body.append(probe);
  H = probe.offsetHeight; probe.remove();
  W = document.documentElement.clientWidth;
  document.documentElement.style.setProperty('--H', H + 'px');
  low = H < 680 && W > H * 1.05; // a short wide page: caption on the left, drawing on the right
  document.documentElement.classList.toggle('low', low);
  mini = W <= 720 || (coarse.matches && H < 520); // a phone, either way up: one barb, and a tap for the rest
  document.documentElement.classList.toggle('mini', mini);
  let y = 0;
  for (let n = 0; n <= LAST; n++) {
    U[n] = H * (n === LAST ? 1.9 : n === 0 ? 0.5 : 1.55); T[n] = n === 0 ? 0 : H * (n === LAST ? 1.1 : 0.6);
    start[n] = y; rest[n] = n === 0 ? 0 : n === LAST ? y + T[n] + H * 0.25 : y + (U[n] + T[n]) / 2; y += U[n];
  }
  secs.forEach((s, n) => {
    const tail = n < LAST ? T[n + 1] + H : H;
    s.style.height = U[n] + tail + (n < LAST ? 0 : H) + 'px'; s.style.marginBottom = -tail + 'px'; s.style.zIndex = String(n + 1);
    const cap = s.querySelector('.cap')!.getBoundingClientRect(), st = stages[n].getBoundingClientRect();
    caps[n] = { x: cap.left - st.left, y: cap.top - st.top, w: cap.width, h: cap.height };
  });
  for (const v of railSvg) v.style.setProperty('--s', '1');
  for (const i of tints) { const r = i.el.getBoundingClientRect(); i.x = r.left + r.width / 2; i.y = r.top + r.height / 2; }
  const mast = railSvg[0].getBoundingClientRect(); scene.edge = W - (mast.left + (mast.width * 41) / 46);
  placeWords();
  size();
}
function placeWords() {
  for (const [i, el] of navs.entries()) {
    const b = el.getBoundingClientRect(), g = getComputedStyle(el), z = parseFloat(g.fontSize), was = words[i];
    if (!b.width) continue;
    words[i] = { text: el.textContent!, x: b.left + parseFloat(g.paddingLeft), y: b.top + b.height / 2 + z * 0.35, size: z, on: was?.on ?? false, off: was?.off ?? false, bold: i === 0 };
    const at = tints.find((k) => k.el === el); if (at) at.x = b.left + b.width / 2;
  }
}
const navs = [$('.home'), $('#gust'), $('#mic'), $('#sound')], words: Word[] = [{ text: '', x: 0, y: 0, size: 1, on: false, off: false, bold: true }].flatMap((w) => [w, { ...w }, { ...w }, { ...w }]);
function size() {
  ratio = Math.min(devicePixelRatio || 1, coarse.matches || W < 700 ? 1.5 : 2) * quality;
  cv.width = Math.round(W * ratio); cv.height = Math.round(H * ratio); dirty = true;
  layoutOverprint(ratio, railSvg); lastRail = -9; wordKey = '';
}
const forceAt = (y: number) => {
  let n = 0; while (n < LAST && start[n + 1] <= y) n++;
  if (n === 0) return 0.3065 * (y / U[0]); // from the first pixel
  if (n === LAST) return 12 + (y - rest[12]) / U[12];
  return n + (y - rest[n]) / U[n];
};
const plateAt = (y: number) => { let n = 0; while (n < LAST && start[n + 1] <= y) n++; return n; };

// --- drawing ---
const scene: Scene = { c, W: 0, H: 0, tall: false, F: 0, k: 0, t: 0, ink: '', field: '', cap: caps[0], a0: 0, a1: 0, bar: 54, solo: false, eye: 0, lite: false, edge: 13, rail: 84, gust: (x, y) => gustAt(x + X0, y, W, H) };
let X0 = 0;
const none: Box = { x: 0, y: 0, w: 0, h: 0 };
function plate(n: number, F: number, t: number, eye: number) {
  const [field, ink] = INKS[n];
  c.fillStyle = field; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = ink;
  scene.W = W; scene.H = H; scene.tall = H > W * 1.05; scene.F = Math.min(F, n + 0.7); scene.k = clamp(F - n, -0.7, 0.7); scene.t = t;
  scene.ink = ink; scene.field = field; scene.cap = caps[n]; scene.eye = eye; scene.lite = W < 700 || quality < 1;
  // beside the caption on short pages; the hurricane has the whole page and goes round it
  scene.rail = mini ? 46 : 84;
  scene.solo = low && n < 12; X0 = scene.solo ? Math.round(W * 0.45) : 0;
  if (scene.solo) { scene.W = W - X0; scene.tall = false; scene.cap = none; }
  openArea(scene); c.save(); c.translate(X0, 0); PLATES[n](scene); c.restore();
  if (!open) printBarbs(c, scales, field, ink, mini ? n : -1); printWords(c, words, field, ink);
  if (n < LAST && !open) printForce(c, n, scales[n], field, ink, mini);
}
/** The edge between two plates leans further the harder it blows. */
const slopeOf = (n: number) => -Math.pow((n - 1) / 11, 1.2) * 0.62;
const edgeX = (n: number, p: number, y: number) => { const m = (Math.abs(slopeOf(n)) * H) / 2; return -m + p * (W + 2 * m) + slopeOf(n) * (y - H / 2); };
const TEETH = 46;
/** The edge as x positions down the page. The violent storm tears its way in; the others are cut. */
const edges = new Float32Array(TEETH + 1);
function edge(n: number, p: number) {
  for (let i = 0; i <= TEETH; i++) edges[i] = edgeX(n, p, (i / TEETH) * H) + (n === 11 ? (noise(i * 0.9, 5) * 0.022 + noise(i * 0.23, 9) * 0.04) * W * Math.min(1, p * 8, (1 - p) * 8) : 0);
  return edges;
}
const eyeR = (p: number) => Math.pow(p, 1.7) * Math.hypot(W, H) * 0.52;

const clips: string[] = secs.map(() => '');
const clip = (i: number, v: string) => { if (clips[i] !== v) { clips[i] = v; stages[i].style.clipPath = v; } };
let shownN = -1, shownP = -1;
function captions(n: number, p: number) {
  const now = p >= 0.5 ? n : n - 1;
  for (let i = 0; i <= LAST; i++) {
    const vis = i === n || (i === n - 1 && p < 1);
    if (!vis) clip(i, '');
    secs[i].classList.toggle('on', vis); secs[i].classList.toggle('now', i === now);
  }
  if (p >= 1) clip(n, 'none');
  else if (n === LAST) {
    const R = eyeR(p), x = W / 2, y = H / 2;
    clip(n - 1, `path(evenodd,"M0 0H${W}V${H}H0ZM${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z")`); clip(n, `circle(${R}px at ${x}px ${y}px)`);
  } else {
    const e = edge(n, p), step = n === 11 ? 1 : TEETH; let pts = '';
    for (let i = 0; i <= TEETH; i += step) pts += `,${e[i].toFixed(1)}px ${((i / TEETH) * H).toFixed(1)}px`;
    clip(n, `polygon(-9px 0${pts},-9px ${H}px)`); clip(n - 1, `polygon(evenodd,-9px -9px,${W + 9}px -9px,${W + 9}px ${H + 9}px,-9px ${H + 9}px,-9px -9px,-9px 0${pts},-9px ${H}px,-9px 0)`);
  }
}
let themed = -1, over = false, backed = false;
function chrome(n: number, p: number, colTop: number) {
  // over the last sheet the rail is links only, so that a thumb on it still scrolls
  if (over !== colTop < H * 0.5) { over = !over; $('.rail').classList.toggle('over', over); document.documentElement.style.background = under(themed); if (over) $('#say').textContent = ''; }
  const back = colTop < 66;
  if (back !== backed) { backed = back; $('.bar').classList.toggle('back', back); }
  for (const i of tints) {
    let k = n;
    if (i.y > colTop) k = 99;
    else if (p < 1) k = (n === LAST ? Math.hypot(i.x - W / 2, i.y - H / 2) < eyeR(p) : i.x < edgeX(n, p, i.y)) ? n : n - 1;
    if (k !== i.n) { i.n = k; const [f, j] = k === 99 ? ['#17124f', '#dbe5ff'] : INKS[k]; i.el.style.setProperty('--field', f); i.el.style.setProperty('--ink', j); i.el.classList.toggle('inked', k === 99); }
  }
  const now = p >= 0.5 ? n : Math.max(0, n - 1);
  if (now !== themed) {
    if (themed >= 0) $('#say').textContent = ''; // what was said was about the last plate
    themed = now;
    const [f, j] = INKS[now], r = document.documentElement.style;
    r.setProperty('--field', f); r.setProperty('--ink', j); r.background = under(now);
    $('meta[name=theme-color]').setAttribute('content', f);
    railLink.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); a.tabIndex = i === now ? 0 : -1; });
    // the first plate has its own, larger microphone button
    words[2].off = now === 0 && !micOn(); $('#mic').style.display = words[2].off ? 'none' : ''; placeWords(); dirty = true;
  }
}
let lastRail = -9, wordKey = '';
const scales = new Float32Array(LAST + 1);
function nav() {
  const key = navs.map((e) => e.getAttribute('aria-pressed')).join();
  if (key === wordKey) return;
  wordKey = key;
  words.forEach((w, i) => { w.on = navs[i].getAttribute('aria-pressed') === 'true'; });
  dirty = true;
}
function rail(pos: number) {
  const puff = pos > 12.5 ? 0 : breath.level, v = pos * 1000 + puff; // nothing moves in the eye
  if (v === lastRail) return;
  lastRail = v;
  for (let i = 0; i <= LAST; i++) { const d = Math.abs(i - pos); scales[i] = (0.88 + 0.32 * Math.exp(-d * d * 1.1) * (1 + puff * 0.12)) * (H < 520 ? 0.78 : 1); railSvg[i].style.setProperty('--s', scales[i].toFixed(3)); }
  dirty = true;
}

// Slow frames: try a coarser canvas once, keep it only if it helped. Some displays simply run at
// 30 frames a second, and there is nothing to gain from blurring the page on those.
let sum = 0, cnt = 0, was = 0, fixed = false, resize = false;
function adapt(ms: number) {
  if (fixed) return;
  sum += ms;
  if (++cnt < 60) return;
  const avg = sum / cnt; sum = cnt = 0;
  if (was) { if (avg > was * 0.88) { quality = Math.min(1, quality / 0.75); resize = true; fixed = true; } was = 0; return; }
  if (avg > 23 && quality > 0.6) { was = avg; quality *= 0.75; resize = true; }
}

// --- the one loop ---
let puffEnd = 0, puffHow = 1;
let time = freeze ?? 2, prev = 0, eyeDone = false, lastY = -1;
const print = $<HTMLDialogElement>('#print'), win = $<HTMLDialogElement>('#window');
function frame(now: number) {
  requestAnimationFrame(frame);
  if (document.hidden) { prev = now; return; }
  const raw = now - (prev || now - 16), dt = Math.min(0.05, raw / 1000);
  prev = now;
  const stillness = calmer.matches || freeze !== null;
  const had = breath.level;
  readMic(); breath.still = calmer.matches; step(raw / 1000);
  breath.puff = now < puffEnd ? puffHow : 0;
  if (breath.level !== had) dirty = true; // the last frame of a gust has to be drawn too
  if (!stillness) time += dt;
  if (print.open) { proof(); return; }
  if (win.open) return;
  const y = Math.max(0, scrollY), n = plateAt(y);
  let p = T[n] ? clamp((y - start[n]) / T[n]) : 1;
  if (calmer.matches) p = p < 0.5 ? 0 : 1;
  const F = forceAt(y), colTop = colophon.getBoundingClientRect().top;
  blowSound(Math.min(12, F), time, n === LAST ? clamp(p * 1.6) : 0);
  const moving = !stillness || !quiet() || dirty || y !== lastY || breath.level > 0;
  if (covered !== colTop <= 0) { covered = !covered; $('#sheet').style.visibility = covered ? 'hidden' : ''; }
  if (resize && colTop > 0) { resize = false; size(); } // empties the canvas, so only just before drawing
  rail(n === LAST ? 12 + p : Math.min(12, n === 0 ? 0 : p < 1 ? n - 1 + p : n)); nav();
  const settled = n === LAST && p >= 1;
  if (!settled) eyeDone = false;
  if ((moving || dirty) && !(settled && eyeDone && !dirty) && colTop > 0) {
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    // a reader who prefers less motion gets one drawing for each force
    const Fd = calmer.matches ? Math.min(12, p < 1 ? n - 1 : n) : F;
    if (p < 1) {
      const R = eyeR(p);
      plate(n - 1, Fd, time, n === LAST ? R : 0);
      c.save(); c.beginPath();
      if (n === LAST) c.arc(W / 2, H / 2, R, 0, 7);
      else { const e = edge(n, p); c.moveTo(-9, 0); for (let i = 0; i <= TEETH; i++) c.lineTo(e[i], (i / TEETH) * H); c.lineTo(-9, H); }
      c.clip(); if (p > 0) plate(n, Fd, time, 0); c.restore();
    } else plate(n, Fd, time, 0);
    eyeDone = settled; dirty = false;
    if (!stillness && raw < 200) adapt(raw);
  }
  if (n !== shownN || p !== shownP) { captions(n, p); shownN = n; shownP = p; }
  chrome(n, p, colTop);
  lastY = y;
}

// --- going somewhere ---
let trip = 0;
function go(n: number, then?: () => void, instant = false) {
  const to = rest[n], from = scrollY, id = ++trip;
  if (calmer.matches || instant || Math.abs(to - from) < 2) { scrollTo({ top: to, behavior: 'instant' }); dirty = true; then?.(); return; }
  const ms = clamp(Math.abs(to - from) / H * 210, 700, 3200), t0 = performance.now();
  const tick = (t: number) => {
    if (id !== trip) return;
    const u = clamp((t - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
    if (u < 1) requestAnimationFrame(tick); else then?.();
  };
  requestAnimationFrame(tick);
}
for (const e of ['wheel', 'touchmove', 'keydown'] as const) addEventListener(e, (v) => { if (!(v.target as Element).closest?.('.rail:not(.over)')) trip++; }, { passive: true });
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('[data-go], .skip');
  if (!a) return;
  e.preventDefault();
  const n = Number((a as HTMLElement).dataset.go ?? 0);
  history.replaceState(null, '', n === LAST ? '#eye' : '#force-' + n);
  if (a.matches('.skip')) { go(0, undefined, true); secs[0].focus({ preventScroll: true }); return; }
  go(n);
});
const fromHash = () => { const m = /^#(?:force-(\d+)|(eye))$/.exec(location.hash); if (m) go(m[2] ? LAST : Math.min(12, Number(m[1])), undefined, true); };
addEventListener('hashchange', fromHash);
// tabbing into a plate that is out of sight brings the wind to it
document.addEventListener('focusin', (e) => {
  const s = (e.target as Element).closest?.<HTMLElement>('.plate');
  if (s && !s.classList.contains('now')) go(Number(s.dataset.n), undefined, true);
});

// --- the rail: drag it, and it clicks from force to force ---
{
  const el = $('.rail'); let on = false, last = -1, moved = false, y0 = 0;
  const pick = (y: number) => { let b = 0, d = 1e9; railItems.forEach((_, i) => { const v = Math.abs(tints[tints.length - railItems.length + i].y - y); if (v < d) { d = v; b = i; } }); return b; };
  const label = (n: number) => railItems.forEach((li, i) => li.classList.toggle('drag', i === n));
  // on a phone the rail is folded away: a tap opens it with its names, and a swipe there just scrolls
  let shut = 0, opened = false;
  const unfold = (v: boolean) => { clearTimeout(shut); if (v) shut = window.setTimeout(() => unfold(false), 3500); if (open !== v) { open = v; el.classList.toggle('open', v); dirty = true; } };
  addEventListener('pointerdown', (e) => { if (open && !(e.target as Element).closest('.rail')) unfold(false); });
  addEventListener('scroll', () => { if (open && !on && !opened) unfold(false); }, { passive: true });
  el.addEventListener('click', (e) => {
    if (!mini || over || e.detail === 0) return; // a click from the keyboard goes straight there
    if (!open) { e.preventDefault(); e.stopPropagation(); unfold(true); } else { opened = true; unfold(true); window.setTimeout(() => { opened = false; unfold(false); }, 900); }
  }, true);
  el.addEventListener('pointerdown', (e) => { if (e.button || over || (mini && !open)) return; if (mini) unfold(true); on = true; moved = false; y0 = e.clientY; last = -1; });
  addEventListener('pointermove', (e) => {
    if (!on) return;
    if (!moved && Math.abs(e.clientY - y0) < 6) return;
    if (!moved) { moved = true; el.setPointerCapture(e.pointerId); }
    const n = pick(e.clientY);
    if (mini) unfold(true);
    if (n !== last) { last = n; label(n); trip++; go(n); }
  });
  const end = () => { if (on) { on = false; label(-1); if (mini && moved) window.setTimeout(() => unfold(false), 700); } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  el.addEventListener('keydown', (e) => {
    const i = railLink.indexOf(document.activeElement as HTMLElement); if (i < 0) return;
    const to = ({ ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: LAST } as Record<string, number>)[e.key];
    if (to === undefined || to < 0 || to > LAST) return;
    e.preventDefault(); railLink[to].tabIndex = 0; railLink[to].focus(); trip++; history.replaceState(null, '', to === LAST ? '#eye' : '#force-' + to); go(to);
  });
  el.addEventListener('dragstart', (e) => e.preventDefault());
}

// --- blowing ---
const mics = [$('#mic'), $('#mic2')];
let refused = false;
const say = $('#say'); let sayT = 0;
const tell = (m: string, quiet = false) => { say.classList.toggle('vh', quiet && W <= 720); say.textContent = m; clearTimeout(sayT); sayT = window.setTimeout(() => (say.textContent = ''), 7000); };
{
  let timer = 0, x0 = 0, y0 = 0, down = false;
  const stop = () => { clearTimeout(timer); down = false; breath.hold = 0; };
  addEventListener('pointerdown', (e) => {
    const t = e.target as Element;
    if (e.button || !e.isPrimary || e.detail > 1 || t.closest('a,button,.rail,dialog,.colophon')) return;
    const words = t.closest('.cap');
    down = true; x0 = e.clientX; y0 = e.clientY; breath.y = clamp(e.clientY / H);
    // on the words a mouse may want to select: a still press blows, a drag selects
    timer = window.setTimeout(() => { if (down) { breath.hold = 1; if (words) getSelection()?.removeAllRanges(); } }, e.pointerType === 'mouse' && !words ? 90 : 230);
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!breath.hold && Math.hypot(e.clientX - x0, e.clientY - y0) > (e.pointerType === 'mouse' ? 5 : 12)) return stop();
    breath.y = clamp(e.clientY / H);
  });
  addEventListener('selectstart', (e) => { if (breath.hold) e.preventDefault(); });
  addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('blur', stop);
  addEventListener('contextmenu', (e) => { if (breath.hold) e.preventDefault(); });

  // Space blows wherever you are on the plates. On a button a tap still presses it, and holding blows;
  // on a microphone button that has been refused it only blows, so nobody is asked twice by accident.
  let since = 0, tap: HTMLElement | null = null, wait = 0, space = false;
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
    const at = document.activeElement as HTMLElement | null;
    if (at?.closest('dialog,.colophon') || (over && (!at || at === document.body))) return;
    e.preventDefault();
    if (e.repeat || space) return;
    space = true; since = performance.now(); breath.y = 0.5;
    tap = at?.closest<HTMLElement>('button') ?? null;
    if (tap && refused && mics.includes(tap)) tap = null;
    wait = window.setTimeout(() => { breath.hold = 1; }, tap ? 230 : 0);
  });
  addEventListener('keyup', (e) => {
    if (e.code !== 'Space' || !space) return;
    e.preventDefault(); space = false; clearTimeout(wait); breath.hold = 0;
    if (tap && performance.now() - since < 230) tap.click();
    tap = null;
  });
}
// every click adds to the gust that is still blowing
$('#gust').addEventListener('click', () => { const now = performance.now(); if (now >= puffEnd) breath.y = 0.5; puffHow = 1; puffEnd = Math.min(Math.max(now, puffEnd) + 900, now + 6000); });

const micLook = () => { const on = micOn(); mics[0].setAttribute('aria-pressed', String(on)); words[2].off = themed === 0 && !on; mics[0].style.display = words[2].off ? 'none' : ''; placeWords(); dirty = true; mics[1].textContent = on ? 'Turn the microphone off' : 'Blow into the microphone'; };
let asking = false;
async function toggleMic() {
  if (asking) return;
  if (micOn()) { stopMic(); micLook(); tell('The microphone is off.'); return; }
  asking = true;
  try { await startMic(); refused = false; tell('Listening. Blow across the microphone.'); }
  catch { refused = true; tell('No microphone, then. Press and hold anywhere on the page, hold the space bar, or use the Gust button.'); }
  asking = false; micLook();
}
mics.forEach((b) => b.addEventListener('click', () => void toggleMic()));
$('#sound').addEventListener('click', () => { setSound(!soundOn()); $('#sound').setAttribute('aria-pressed', String(soundOn())); });

// --- what is moving outside? ---
let chosen = -1;
$('#ask').addEventListener('click', () => { win.showModal(); });
$$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog')!.close()));
$$('[data-see]').forEach((b) => b.addEventListener('click', () => {
  const n = Number(b.dataset.see);
  chosen = n; win.close();
  $$('[data-take]').forEach((x) => (x.textContent = Number(x.dataset.take) === n ? "Take today's plate" : 'Take this plate'));
  $$('[data-take]').forEach((x) => x.classList.toggle('chosen', Number(x.dataset.take) === n));
  go(n, () => { tell(`That is force ${n}, ${FORCES[n].name.toLowerCase()}. Take the plate if you like.`, true); // the caption says it on a phone, and this would cover the plate
    $(`[data-take="${n}"]`).focus({ preventScroll: true }); });
}));

// --- the press: the plate keeps your strongest breath ---
const pv = $<HTMLCanvasElement>('#proof'), pc = pv.getContext('2d', { alpha: false })!, ptext = $('#ptext'), puff = $('#puff');
const live = newSnap(), best = newSnap();
let pn = 0, peak = 0, caught = false, blew = false, fresh = false, tCaught = 2;
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const reach = (s: { b: Float32Array }) => { let v = 0; for (let i = 0; i < 30; i++) v += s.b[i]; return v / 30; };
function proof() {
  snap(live);
  const r = reach(live);
  // every new breath starts a new plate; what is left of the last one in the air does not count
  const blowing = breath.hold > 0 || breath.mic > 0.12;
  if (blowing && !blew) { caught = false; peak = 0; fresh = true; }
  blew = blowing;
  if (!caught && fresh) {
    if (r > peak) { peak = r; best.b.set(live.b); best.y = live.y; tCaught = time; }
    else if (!blowing && peak > 0.12 && r < peak * 0.8) { caught = true; ptext.textContent = 'Caught at your strongest breath. Save it, or blow again for another.'; }
  }
  drawPoster(pc, 800, 1200, pn, caught ? tCaught : time, caught ? best : live, today(), chosen === pn);
}
function openPress(n: number) {
  pn = n; peak = 0; caught = false; blew = false; fresh = false; ptext.textContent = 'Blow, and the plate prints at your strongest breath.';
  const [ground, words] = n === 12 ? ['#5a2583', '#f7d3ff'] : ['#17124f', '#dbe5ff'];
  print.style.setProperty('--ink', ground); print.style.setProperty('--field', words);
  const hp = $('#hp').style; hp.fontWeight = String(Math.max(220, wght(n))); hp.fontStretch = Math.max(90, wdth(n)) + '%';
  $('#hp').textContent = chosen === n ? "Today's plate" : `Force ${n}`;
  print.showModal(); $('#save').focus();
}
$$('[data-take]').forEach((b) => b.addEventListener('click', () => openPress(Number(b.dataset.take))));
const hold = (v: number) => { breath.y = 0.45; breath.hold = v; puff.classList.toggle('on', v > 0); };
puff.addEventListener('pointerdown', (e) => { puff.setPointerCapture(e.pointerId); hold(1); });
for (const e of ['pointerup', 'pointercancel', 'blur'] as const) puff.addEventListener(e, () => hold(0));
puff.addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); hold(1); } });
puff.addEventListener('keyup', () => hold(0));
puff.addEventListener('contextmenu', (e) => e.preventDefault());
print.addEventListener('close', () => { hold(0); dirty = true; });
win.addEventListener('close', () => { dirty = true; });
$('#save').addEventListener('click', () => {
  const o = document.createElement('canvas'); o.width = 1600; o.height = 2400;
  if (!caught) { snap(best); tCaught = time; }
  drawPoster(o.getContext('2d')!, 1600, 2400, pn, tCaught, best, today(), chosen === pn);
  o.toBlob((b) => {
    if (!b) { ptext.textContent = 'The plate could not be made. Try again.'; return; }
    const a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(b);
    a.download = `beaufort-force-${pn}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    ptext.textContent = 'Saved. It is in your downloads.';
  }, 'image/png');
});

// --- begin ---
let rw = 0, rh = 0;
addEventListener('resize', () => {
  // a phone's address bar sliding away is not a resize
  if (innerWidth === rw && Math.abs(innerHeight - rh) < 130 && coarse.matches) return;
  const F = plateAt(scrollY), at = (scrollY - start[F]) / U[F];
  rw = innerWidth; rh = innerHeight; layout(); scrollTo({ top: start[F] + at * U[F], behavior: 'instant' });
});
calmer.addEventListener('change', () => { dirty = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { breath.hold = 0; if (micOn()) { stopMic(); micLook(); } } });
if ('scrollRestoration' in history && location.hash) history.scrollRestoration = 'manual';
await Promise.all([loadFace(import.meta.env.BASE_URL), document.fonts.load('420 17px "Science Gothic"').catch(() => 0)]);
rw = innerWidth; rh = innerHeight;
layout(); fromHash();
// one soft breath across the first plate, unasked, so that the idea is seen before it is read
const softly = () => { if (scrollY < 40 && !document.hidden && breath.level === 0) { breath.y = 0.4; puffHow = 0.42; puffEnd = prev + 750; } };
if (freeze === null && !calmer.matches) { if ('__tick' in window) (window as unknown as { __breath: () => void }).__breath = softly; else setTimeout(softly, 1000); }
requestAnimationFrame((t) => { frame(t); requestAnimationFrame(() => { (window as unknown as { __ready: boolean }).__ready = true; }); });
