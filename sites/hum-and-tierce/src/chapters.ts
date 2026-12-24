// The parts of the page that are words, lines and buttons rather than metal.
import { MODES, noteOf, voiceOf, type Sounding } from './acoustics.ts';
import { bell, clamp, flags, onBell, setText, MAX_TEXT, cleanText } from './store.ts';
import { bow, bellWav, audioRunning, audioTime, playStrike, prepare, unlock, type Bow, type Voice } from './audio.ts';
import { hold, ring, excite } from './ring.ts';
import { el, mm } from './drawing.ts';
import { GAP, METHOD, ROUNDS, SWING, rowStart, type Row } from './ringing.ts';
import { RATIO } from './pose.ts';
import { encodeBell } from './profile.ts';
import { drawingSvg } from './export.ts';
import { view } from './view.ts';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

// ---- navigation: a dimension line, with the current section between the arrows ----------------------------
export function initNav(els: HTMLElement[]) {
  const ol = $('.measure ol'), items = els.map((e) => {
    const li = document.createElement('li'), a = document.createElement('a');
    a.href = '#' + e.id; a.appendChild(document.createElement('span')).textContent = e.dataset.name!; li.appendChild(a); ol.appendChild(li); return a;
  });
  const bar = document.createElement('i'); bar.className = 'span'; ol.appendChild(bar);
  let cur = -1;
  return (i: number, p: number) => {
    bar.style.setProperty('--p', p.toFixed(3));
    if (i === cur) return; cur = i;
    items.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    bar.style.setProperty('--i', String(i));
  };
}

// ---- lines that come and go with the scroll ---------------------------------------------------------------
const steps = $$<HTMLElement>('.step').map((e) => ({ e, from: +e.dataset.from!, to: +e.dataset.to!, ch: e.closest<HTMLElement>('.chapter')!.id, on: null as boolean | null }));
export function frameSteps(id: string, p: number) {
  for (const s of steps) { const q = s.ch === id ? p : 0, on = q >= s.from && q < s.to; if (on !== s.on) { s.on = on; s.e.classList.toggle('on', on); } }
}
const deg = $('.deg'), degSay = $('.thermo-say'), yearsNow = $<HTMLElement>('.years-now'), yearsB = $('.years-now b'), yearsBox = $<HTMLElement>('.years');
let lastDeg = '';
/** `heat` 1 to 0, `fill` and `flow` from the pour itself, never from a blend with the chapter before. */
export function frameThermo(heat: number, fill: number, flow: number) {
  const t = Math.round((15 + 1085 * Math.pow(heat, 0.72)) / 5) * 5, s = (heat >= 1 ? 1100 : t).toLocaleString('en-GB');
  const say = heat >= 1 ? (fill < 0.01 && flow < 0.5 ? 'Ready to pour' : fill < 1 ? 'Pouring' : 'Full') : t > 1000 ? 'Yellow, and setting' : t > 850 ? 'Orange' : t > 525 ? 'Red' : t > 60 ? 'Going dark' : 'Cold, and it is bronze';
  if (s + say === lastDeg) return; lastDeg = s + say; deg.textContent = s; degSay.textContent = say;
}
export function frameYears(p: number) { const y = Math.round(clamp((p - 0.02) / 0.9) * 400); yearsBox.style.setProperty('--p', (y / 400).toFixed(4)); if (yearsB.textContent !== String(y)) yearsB.textContent = String(y); void yearsNow; }

// ---- five partials to bow ------------------------------------------------------------------------------------
const NUM = ['', 'one key', 'two keys', 'three keys', 'four keys', 'five keys', 'six keys', 'seven keys', 'eight keys', 'nine keys', 'ten keys', 'eleven keys', 'twelve keys', 'thirteen keys', 'fourteen keys'];
const INTERVAL: Record<number, string> = { [-12]: 'an octave below the note', 3: 'a minor third above', 4: 'a major third above', 5: 'a fourth above', 7: 'a fifth above', 12: 'an octave above' };
/** Where a partial of this bell really lies against its note. */
function against(hz: number, strike: number) {
  const c = 1200 * Math.log2(hz / strike), n = Math.round(c / 100), off = c - n * 100;
  if (n === 0) return Math.abs(off) < 6 ? 'the note itself' : `a shade ${off > 0 ? 'above' : 'below'} the note`;
  if (Math.abs(off) < 20 && INTERVAL[n]) return INTERVAL[n];
  return `about ${NUM[Math.min(14, Math.abs(n))]} ${n > 0 ? 'above' : 'below'} the note`;
}
const PATTERN = (m: number, node: number) => `${m * 2} still lines from lip to crown${node ? ` and a still ring ${node < 0.3 ? 'near the lip' : 'round the waist'}` : ''}`;
interface String5 { row: HTMLButtonElement; path: SVGPathElement; amp: number; bow: Bow | null; x: number; v: number; push: number }
const strings: String5[] = [];
export function initStrings() {
  const box = $('.strings');
  bell.partials.forEach((p0, k) => {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'string'; row.style.setProperty('--k', String(4 - k));
    row.innerHTML = '<span class="tab"><b></b><em></em></span>';
    const svg = el('svg', { preserveAspectRatio: 'none', viewBox: '0 0 1000 60', 'aria-hidden': 'true' }), path = el('path', { d: 'M0 30H1000' }, svg);
    row.appendChild(svg); box.appendChild(row);
    const s: String5 = { row, path, amp: 0, bow: null, x: 0, v: 0, push: 0 }; strings.push(s);
    const start = () => { if (s.bow) return; unlock(); for (const o of strings) if (o !== s) stop(o); s.bow = bow(bell.partials[k]); s.push = 0.45; s.bow?.pressure(0.45); ring.solo = k; row.classList.add('bowed'); };
    // A finger may only be passing on its way down the page: bow on a sideways move or a short hold, never on a swipe.
    let wait = 0, y0 = 0, quiet = false;
    const begin = (e: PointerEvent) => { clearTimeout(wait); wait = 0; quiet = e.pointerType === 'touch' && !audioRunning(); start(); };
    row.addEventListener('pointerdown', (e) => {
      if (e.button) return; s.x = e.clientX; y0 = e.clientY; quiet = false;
      if (e.pointerType === 'touch') wait = window.setTimeout(() => begin(e), 140); else begin(e);
      try { row.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    });
    row.addEventListener('pointermove', (e) => {
      if (wait && Math.abs(e.clientX - s.x) > 7 && Math.abs(e.clientX - s.x) > Math.abs(e.clientY - y0)) begin(e);
      if (!s.bow) return; s.v = s.v * 0.7 + Math.abs(e.clientX - s.x) * 0.3; s.x = e.clientX; s.push = clamp(0.4 + s.v / 26, 0.4, 1); s.bow.pressure(s.push);
    });
    row.addEventListener('pointerup', () => {
      // Touch only unlocks sound when it lifts, so a tap, or a first silent stroke, is answered with a stroke of its own.
      const tap = wait !== 0; clearTimeout(wait); wait = 0;
      if (tap || quiet) { stop(s); start(); s.push = 0.8; s.bow?.pressure(0.8); const b = s.bow; setTimeout(() => { if (s.bow === b) stop(s); }, 700); } else stop(s);
    });
    row.addEventListener('pointercancel', () => { clearTimeout(wait); wait = 0; stop(s); });
    row.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); s.push = 0.8; s.bow?.pressure(0.8); } });
    row.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(s); } });
    row.addEventListener('blur', () => stop(s));
    // Assistive tech sends a bare click: give it a long bow stroke.
    row.addEventListener('click', (e) => { if (e.detail === 0 && !s.bow) { start(); setTimeout(() => stop(s), 1600); } });
    void p0;
  });
  onBell((b) => b.partials.forEach((p, k) => {
    $('b', strings[k].row).textContent = p.name[0].toUpperCase() + p.name.slice(1); $('em', strings[k].row).textContent = `${Math.round(p.hz)} Hz, ${against(p.hz, b.strike)}`;
    strings[k].row.setAttribute('aria-label', `Bow the ${p.name}, ${Math.round(p.hz)} hertz, ${against(p.hz, b.strike)}. ${PATTERN(MODES[p.name].m, MODES[p.name].node)}.`);
  }));
}
function stop(s: String5) { if (!s.bow) return; s.bow.release(); s.bow = null; s.row.classList.remove('bowed'); }
export const stopBows = () => strings.forEach(stop);
export function frameStrings(active: boolean, time: number) {
  if (!active) { if (ring.solo >= 0) { stopBows(); ring.solo = -1; } return; }
  strings.forEach((s, k) => {
    if (s.bow) { hold(k, 0.55 + 0.5 * s.push); s.push *= 0.985; for (let j = 0; j < 5; j++) if (j !== k) ring.amp[j] *= 0.9; }
    const a = ring.solo === k ? ring.amp[k] : 0;
    if (a < 0.004 && s.amp < 0.004) return;
    s.amp = a; const loops = k + 1, w = flags.reduced ? 1 : Math.sin(time * (23 + k * 4)); let d = '';
    for (let i = 0; i <= 64; i++) d += (i ? 'L' : 'M') + (i * 15.625).toFixed(1) + ' ' + (30 + Math.sin((i / 64) * Math.PI * loops) * a * 24 * w).toFixed(2);
    s.path.setAttribute('d', d);
  });
  if (ring.solo >= 0 && ring.amp[ring.solo] === 0) ring.solo = -1;
}

// ---- the tower ----------------------------------------------------------------------------------------------------
export const angles = new Float32Array(6);
type Call = 'rest' | 'rounds' | 'bob';
const peal = { call: 'rest' as Call, t0: 0, next: 0, raise: 0, follow: 6, voices: [] as Voice[], offset: 0, shown: -1 };
const now = () => performance.now() / 1000;
/** Rows of rounds before the method's own opening row of rounds. One, so that two are rung: hand, then back, and the
 *  first change falls at handstroke as it must (Frank King, Ringing Elementary Minor Methods, cl.cam.ac.uk/~fhk1/Bells/hbellbook.pdf). */
const LEAD_IN = 1;
const RAISE = 1.5;
const rowAt = (i: number): Row | null => (i < 0 ? null : peal.call === 'rounds' || i < LEAD_IN ? ROUNDS : METHOD[i - LEAD_IN] ?? null);
const lastRow = () => (peal.call === 'bob' ? LEAD_IN + METHOD.length - 1 : Infinity);
export const scaled = (b: number): Sounding => voiceOf(bell.profile, RATIO[b - 1]);
let calls: HTMLButtonElement[] = [], blue: SVGPathElement, treble: SVGPathElement, reveal: SVGSVGElement, head: SVGGElement, digits: SVGTextElement[][] = [], tick = 0, strip: HTMLElement;
/** Rows on the paper. The paper stays blank until somebody rings, and keeps what was rung. */
let written = 0, shownRows = 0;

const section = $<HTMLElement>('#tower'), homeSay = $('.home-say');
function call(c: Call) {
  for (const v of peal.voices) v.stop(); peal.voices = [];
  clearInterval(tick);
  if (c !== 'rest') {
    const ctx = unlock(); voices = [1, 2, 3, 4, 5, 6].map(scaled); for (let b = 1; b <= 6; b++) prepare(scaled(b), [2], 8);
    if (c === 'bob') { written = 0; section.classList.add('ringing'); section.classList.remove('home'); homeSay.textContent = ''; }
    const raised = peal.raise > 0.98; peal.call = c; peal.next = 0; peal.t0 = now() + (raised ? 0.7 : RAISE + 0.5);
    peal.offset = ctx ? ctx.currentTime - now() : 0; tick = window.setInterval(schedule, 70);
  } else peal.call = 'rest';
  for (const b of calls) { if (b.dataset.call === 'stand') b.disabled = c === 'rest'; else b.setAttribute('aria-pressed', String(b.dataset.call === c)); }
}
export const stand = () => { if (peal.call !== 'rest') call('rest'); };
let voices: Sounding[] = [];
const nums: HTMLElement[] = [], struck = new Float64Array(6).fill(-9);
/** Six numbers along the top of the paper, each under its bell, lit while it sounds. */
export function frameNumbers(xs: number[] | null) { if (!xs) return; const t = now() - peal.t0; for (let b = 0; b < 6; b++) { nums[b].style.transform = `translateX(${xs[b].toFixed(1)}px)`; let on = false; if (peal.call !== 'rest' && t > -0.1) { const i = Math.max(0, Math.floor(t / (6.5 * GAP)) - 1); for (let k = i; k < i + 3; k++) { const r = k <= lastRow() ? rowAt(k) : null; if (!r) break; const at = rowStart(k) + r.indexOf(b + 1) * GAP; if (t >= at && t < at + 0.42) on = true; } } if (on !== nums[b].classList.contains('on')) nums[b].classList.toggle('on', on); } void struck; }
function schedule() {
  if (document.hidden) { stand(); return; }
  if (audioRunning()) peal.offset = audioTime() - now();
  for (;;) {
    const row = Math.floor(peal.next / 6), pos = peal.next % 6, r = row <= lastRow() ? rowAt(row) : null;
    if (!r) { if (now() > peal.t0 + rowStart(row) + 1.2) { peal.voices = []; call('rest'); written = 61; section.classList.add('home'); homeSay.textContent = 'Sixty rows, and home.'; } return; }
    const t = peal.t0 + rowStart(row) + pos * GAP; if (t > now() + 0.28) return;
    if (t > now() - 0.05) {
      const b = r[pos], v = playStrike(voices[b - 1], 0.7, t + peal.offset, (b - 3.5) * 0.17, 0.5 + 0.1 * Math.random());
      if (v) { peal.voices.push(v); if (peal.voices.length > 26) peal.voices.shift(); }
    }
    peal.next++;
  }
}
/** Angle of each bell now: mouth up when set, a full circle for every blow. */
export function frameTower(active: boolean, dt: number) {
  if (!active) { if (written || peal.raise) { stand(); written = 0; write(0); section.classList.remove('ringing', 'home'); homeSay.textContent = ''; } peal.raise = 0; angles.fill(0); return; }
  const up = peal.call !== 'rest'; peal.raise = clamp(peal.raise + (up ? dt / RAISE : -dt / 2.2));
  const lift = peal.raise * peal.raise * (3 - 2 * peal.raise), t = now() - peal.t0;
  for (let b = 1; b <= 6; b++) {
    let a = 1; // turned to mouth up on the first side
    if (up && !flags.reduced) {
      const guess = Math.max(0, Math.floor(t / (6.5 * GAP)) - 1);
      for (let i = guess; i < guess + 4; i++) {
        const r = i <= lastRow() ? rowAt(i) : null; if (!r) break;
        const blow = rowStart(i) + r.indexOf(b) * GAP, u = (t - blow) / SWING + 0.7, side = i % 2 ? -1 : 1;
        if (u >= 1) { a = -side; continue; }
        if (u > 0) { const e = u < 0.5 ? 4 * u * u * u * (1 - u * 0.0) : 1 - Math.pow(-2 * u + 2, 3) / 2; a = side * (1 - 2 * e); } else a = side;
        break;
      }
    }
    angles[b - 1] = flags.reduced ? 0 : a * lift * Math.PI * 0.985;
  }
  if (up && peal.call === 'bob') {
    let i = 0; while (i < lastRow() && t >= rowStart(i + 1)) i++;
    written = t < 0 ? 0 : clamp(i + clamp((t - rowStart(i)) / (6.5 * GAP)) - LEAD_IN, 0, 61);
  }
  write(written);
}
let size = { w: 1, h: 1, col: 20, lane: 60, px: 20, py: 24 };
const X = (row: number) => size.px + row * size.col, Y = (place: number) => size.py + place * size.lane;
const pathOf = (b: number) => METHOD.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r.indexOf(b)).toFixed(1)}`).join('');
let lastRows = -1;
function write(rows: number) {
  if (rows === lastRows) return; lastRows = rows;
  reveal.style.clipPath = `inset(0 ${(100 - (rows <= 0 ? 0 : X(Math.min(60, rows)) / size.w) * 100).toFixed(2)}% 0 0)`;
  const n = rows <= 0 ? 0 : Math.min(61, Math.floor(rows) + 1);
  while (shownRows < n) digits[shownRows++]?.forEach((d) => d.classList.add('on')); while (shownRows > n) digits[--shownRows]?.forEach((d) => d.classList.remove('on'));
  const at = Math.min(60, Math.max(0, rows)), k = Math.floor(at), f = at - k, a = METHOD[k].indexOf(peal.follow), b = METHOD[Math.min(60, k + 1)].indexOf(peal.follow);
  head.style.opacity = rows > 0 ? '1' : '0'; head.setAttribute('transform', `translate(${X(at).toFixed(1)} ${Y(a + (b - a) * f).toFixed(1)})`);
  // On a phone the paper is wider than the window and runs past, with the newest row always in sight.
  const box = strip.parentElement!.clientWidth; strip.style.transform = size.w > box + 2 ? `translateX(${(-clamp(X(at) - box * 0.68, 0, size.w - box)).toFixed(1)}px)` : '';
}
function drawFollow(b: number) { peal.follow = b; blue.setAttribute('d', pathOf(b)); lastRows = -1; write(written); }
/** Rule the paper for this window: sixty-one columns, six lanes, digits big enough to read from the back of the ringing chamber. */
export function layoutMethod() {
  if (!strip) return;
  const box = strip.parentElement!, W = box.clientWidth, H = box.clientHeight, small = view.mobile;
  size = { px: 22, py: small ? 20 : 24, h: H, col: small ? 30 : (W - 44) / 60, w: small ? 44 + 60 * 30 : W, lane: (H - (small ? 40 : 48)) / 5 };
  strip.style.width = size.w + 'px'; strip.innerHTML = '';
  const layer = (cls: string) => { const o = el('svg', { viewBox: `0 0 ${size.w} ${H}`, width: size.w, height: H, class: cls, 'aria-hidden': 'true' }); strip.appendChild(o); return o; };
  const base = layer('ruled'); for (let i = 12; i <= 60; i += 12) el('path', { class: 'lead', d: `M${(X(i) - size.col / 2).toFixed(1)} 0V${H}` }, base);
  for (let k = 0; k < 6; k++) el('path', { class: 'lane', d: `M0 ${Y(k)}H${size.w}` }, base);
  reveal = layer('lines'); treble = el('path', { class: 'treble', d: pathOf(1) }, reveal); blue = el('path', { class: 'blue', d: pathOf(peal.follow) }, reveal); void treble;
  const top = layer('digits'); digits = METHOD.map((r, i) => r.map((b, k) => { const t = el('text', { x: X(i).toFixed(1), y: (Y(k) + 5.5).toFixed(1) }, top); t.textContent = String(b); return t; }));
  head = el('g', {}, layer('dot')); el('circle', { r: 9, class: 'head' }, head);
  shownRows = 0; lastRows = -1; write(written);
}
/** The finished course as a sheet: every row, the treble, and the line that was followed. */
function courseSvg() {
  const col = 22, lane = 58, px = 60, py = 150, x = (i: number) => px + i * col, y = (k: number) => py + k * lane, w = px * 2 + 60 * col, path = (b: number) => METHOD.map((r, i) => `${i ? 'L' : 'M'}${x(i)} ${y(r.indexOf(b))}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${py + 5 * lane + 90}"><title>Plain Bob Minor, a plain course</title><style>text{font:600 17px Grenze,Georgia,serif;fill:#0d3a36;text-anchor:middle;stroke:#cfe2d7;stroke-width:5;paint-order:stroke}.t{font-size:30px;text-anchor:start;stroke:none}.s{font:400 18px Grenze,Georgia,serif;text-anchor:start;stroke:none}</style><rect width="100%" height="100%" fill="#cfe2d7"/>
<text class="t" x="${px - 8}" y="62">Plain Bob Minor</text><text class="s" x="${px - 8}" y="92">Sixty rows, the line of ${peal.follow === 6 ? 'the tenor' : 'number ' + peal.follow}, rung on six bells with a tenor in ${bell.note.name}${bell.text ? ', "' + bell.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '"' : ''}</text>
${[12, 24, 36, 48, 60].map((i) => `<path d="M${x(i) - col / 2} ${py - 26}V${y(5) + 26}" stroke="#0d3a36" opacity=".4"/>`).join('')}<path d="${path(1)}" fill="none" stroke="#0d3a36" stroke-width="1.5"/><path d="${path(peal.follow)}" fill="none" stroke="#1c4f8a" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
${METHOD.map((r, i) => r.map((b, k) => `<text x="${x(i)}" y="${y(k) + 6}">${b}</text>`).join('')).join('')}</svg>`;
}
export function initTower() {
  const list = $('.bell-numbers'); for (let b = 1; b <= 6; b++) { const e = document.createElement('li'); e.textContent = String(b); list.appendChild(e); nums.push(e); }
  $('.take-line').addEventListener('click', () => save(new Blob([courseSvg()], { type: 'image/svg+xml' }), 'plain-bob-minor.svg'));
  strip = $<HTMLElement>('.method .strip'); const set = $('.follow div');
  for (let b = 2; b <= 6; b++) { const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="follow" value="${b}"${b === 6 ? ' checked' : ''}><span>${b === 6 ? 'yours' : b}</span>`; set.appendChild(l); }
  set.addEventListener('change', (e) => drawFollow(+(e.target as HTMLInputElement).value));
  calls = $$<HTMLButtonElement>('.calls button'); for (const b of calls) b.addEventListener('click', () => call(b.dataset.call === 'stand' ? 'rest' : (b.dataset.call as Call)));
}

// ---- commission --------------------------------------------------------------------------------------------------------
export const typing = { focus: false, caret: 1, last: -1e9 };
export function shareUrl() {
  const u = new URL(location.href); u.search = ''; u.hash = '';
  u.searchParams.set('bell', encodeBell(bell.params)); if (bell.text) u.searchParams.set('text', bell.text); return u.href;
}
export const fileName = (ext: string) => `hum-and-tierce-${noteOf(bell.strike).name.toLowerCase().replace(' ', '-')}-${Math.round(bell.params.lip * 1000)}mm.${ext}`;
function save(blob: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
export function initCommission() {
  const input = $<HTMLInputElement>('#inscription'), room = $<HTMLElement>('.room'), said = $('.said'), form = $<HTMLFormElement>('.commission');
  const say = (t: string) => { said.textContent = t; };
  const mark = () => { room.style.setProperty('--used', String([...bell.text].length / MAX_TEXT)); input.style.setProperty('--fit', String(Math.min(1, 17 / Math.max(1, bell.text.length)))); typing.caret = input.value.length ? (input.selectionEnd ?? input.value.length) / input.value.length : 1; };
  input.value = bell.text; mark();
  input.addEventListener('input', () => { typing.last = performance.now(); const c = cleanText(input.value); if (c !== input.value) { if (c.length < [...input.value].slice(0, MAX_TEXT).join('').replace(/\s+/g, ' ').length) say('There is no blackletter for that, so it was left out.'); const at = input.selectionEnd ?? c.length; input.value = c; input.setSelectionRange(at, at); } setText(c); mark(); });
  input.addEventListener('focus', () => { typing.focus = true; typing.last = performance.now(); mark(); if (input.value === 'Vivos voco') input.select(); }); input.addEventListener('blur', () => { typing.focus = false; setText(input.value.trim()); });
  input.addEventListener('keyup', mark); form.addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
  const act: Record<string, (b: HTMLButtonElement) => void | Promise<void>> = {
    async wav(b) { b.disabled = true; say('Ringing it once more, quietly.'); try { save(await bellWav(bell.voice), fileName('wav')); say('Saved. It is one strike, with the tower round it.'); } catch { say('The sound could not be saved in this browser.'); } b.disabled = false; },
    async svg() { save(new Blob([await drawingSvg()], { type: 'image/svg+xml' }), fileName('svg')); say('Saved, with your dimensions, note and weight on it.'); },
    async link() { const u = shareUrl(); try { sessionStorage.setItem('ours', new URL(u).search); } catch { /* private window */ } history.replaceState(null, '', u + location.hash); try { await navigator.clipboard.writeText(u); say('Copied. Anyone who opens it gets this bell.'); } catch { say('The link is in the address bar, ready to copy.'); } },
  };
  for (const b of $$<HTMLButtonElement>('[data-take]')) b.addEventListener('click', () => void act[b.dataset.take!](b));
}
export { excite, mm, view };
