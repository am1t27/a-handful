// What the drawing says in words and on the scale: the note, the verdict, and five partials on a ruler of pitch.
import { MODES, meaning, verdict } from './acoustics.ts';
import { bell, clamp, onBell, setBell } from './store.ts';
import { view } from './view.ts';
import { IDEAL, buildProfile, type BellParams } from './profile.ts';
import { isMuted, onMute, setMuted, unlock } from './audio.ts';
import { ring, M } from './ring.ts';
import { el } from './drawing.ts';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
/** The ruler runs from the lowest hum to the highest nominal anyone can draw comfortably. */
let LOW = 45, HIGH = 3200;
const at = (hz: number) => clamp((Math.log(hz / LOW) / Math.log(HIGH / LOW)) * 100, 1.5, 98.5);
const octaves: [HTMLElement, number][] = [];
/** A phone gets a shorter ruler, so the five marks stay apart. */
export function placeScale() {
  LOW = view.mobile ? 100 : 45; HIGH = view.mobile ? 1150 : 3200;
  for (const [t, hz] of octaves) { t.style.left = at(hz) + '%'; t.hidden = hz < LOW || hz > HIGH; }
  // On a phone the plain-words line takes the place of the introduction once that has done its job.
  $(view.mobile ? '.hero-copy' : '.reading').insertBefore($('.meaning'), view.mobile ? $('.hero-copy .shapes') : null);
  marks(bell.partials);
}
function marks(ps: typeof bell.partials) {
  // The ruler slides by whole octaves to keep a very small or very large bell on it; its ticks are all Cs, so they stay put.
  const hz = ps.map((p) => p.hz); while (Math.max(...hz) > HIGH * 0.97) { LOW *= 2; HIGH *= 2; } while (Math.min(...hz) < LOW * 1.03) { LOW /= 2; HIGH /= 2; }
  // Names go above their mark, or below when the name before them is in the way.
  const wide = document.querySelector<HTMLElement>('.scale-in')!.clientWidth / 100, end = [-99, -99];
  for (const { p, i } of ps.map((p, i) => ({ p, i })).sort((a, b) => a.p.hz - b.p.hz)) {
    const x = at(p.hz) * wide, half = p.name.length * (view.mobile ? 3.1 : 3.7) + 2, low = x - half < end[0] && x - half - end[1] > x - half - end[0];
    end[low ? 1 : 0] = x + half; rings[i].dot.classList.toggle('low', low);
  }
 ps.forEach((p, i) => { rings[i].dot.style.left = at(p.hz) + '%'; rings[i].idealMark.style.left = at(p.idealHz) + '%'; rings[i].dot.classList.toggle('off', Math.abs(p.cents) > 12); }); }
const relation = ['an octave below', 'the strike note', 'a minor third above', 'a fifth above', 'an octave above'];

export const kg = (w: number) => (w < 100 ? w.toFixed(0) : (Math.round(w / 5) * 5).toLocaleString('en-GB')) + ' kg';
const SHAPES: [string, Partial<BellParams>][] = [
  ['True bell', IDEAL],
  ['Dinner gong', { lip: 0.7, height: 0.36, waist: 0.88, shoulder: 0.78, thickness: 0.044, flare: 0.1 }],
  ['Steeple', { lip: 0.86, height: 1.42, waist: 0.5, shoulder: 0.4, thickness: 0.08, flare: 0.9 }],
  ['Cow bell', { lip: 0.42, height: 1.05, waist: 0.86, shoulder: 0.72, thickness: 0.05, flare: 0 }],
];
const rings: { path: SVGPathElement; dot: HTMLElement; idealMark: HTMLElement }[] = [];
let lastEnergy = -1;

export function initPanel(settle: () => void) {
  const sound = $<HTMLButtonElement>('.sound');
  sound.addEventListener('click', () => { unlock(); setMuted(!isMuted()); });
  onMute((m) => { sound.setAttribute('aria-pressed', String(!m)); sound.querySelector('span')!.textContent = m ? 'Sound off' : 'Sound on'; });

  const box = $<HTMLElement>('.scale-in');
  for (const hz of [65.4, 130.8, 261.6, 523.3, 1046.5, 2093]) { const t = document.createElement('i'); t.className = 'octave'; octaves.push([t, hz]); box.appendChild(t); }
  bell.partials.forEach((p) => {
    const idealMark = document.createElement('i'); idealMark.className = 'ideal-mark'; box.appendChild(idealMark);
    const dot = document.createElement('div'); dot.className = 'partial ' + p.name;
    const s = el('svg', { viewBox: '-20 -20 40 40' }); el('circle', { r: 11, class: 'still' }, s);
    const path = el('path', {}, s); dot.append(s, Object.assign(document.createElement('span'), { textContent: p.name[0].toUpperCase() + p.name.slice(1) }));
    box.appendChild(dot); rings.push({ path, dot, idealMark });
  });
  new ResizeObserver(() => marks(bell.partials)).observe(box);
  const shapes = $<HTMLElement>('.shapes');
  for (const [name, q] of SHAPES) {
    const b = document.createElement('button'); b.type = 'button';
    const p = buildProfile({ ...IDEAL, ...q }), k = 26 / Math.max(p.height, p.radius * 1.6);
    const pts = p.outer.filter((_, i) => i % 4 === 0 || i === p.outer.length - 1);
    const d = 'M' + [...pts.map(([r, y]) => [-r, y]), ...[...pts].reverse().map(([r, y]) => [r, y])].map(([x, y]) => `${(x * k).toFixed(1)} ${(-y * k).toFixed(1)}`).join('L') + 'Z';
    const s = el('svg', { viewBox: '-18 -28 36 30', 'aria-hidden': 'true' }); el('path', { d }, s);
    b.append(s, Object.assign(document.createElement('span'), { textContent: name })); b.addEventListener('click', () => { setBell(q); settle(); }); shapes.appendChild(b);
  }
  // The plain-words line is there the first time a bell is in tune and the first time it is not. After that you know.
  const plain = $<HTMLElement>('.meaning'), told = { tune: false, off: false }; let was = ''; const first = bell.params;
  const name = $('.note-name'), more = $('.note-more'), say = $('.verdict'), scale = $('.scale');
  onBell((b) => {
    const sharp = b.note.name.split(' ');
    name.textContent = sharp[0]; name.classList.toggle('has-acc', sharp.length > 1);
    more.innerHTML = `<span>${sharp[1] ? `<b>${sharp[1]}</b> ` : ''}${Math.round(b.strike)} Hz</span><span>${kg(b.weight)}</span>`;
    say.textContent = verdict(b.partials);
    const now = b.partials.some((p) => Math.abs(p.cents) >= 6) ? 'off' : 'tune';
    if (was && was !== now) told[was as 'tune' | 'off'] = true; was = now;
    plain.textContent = told[now] ? '' : meaning(b.partials);
    if (b.params !== first) document.documentElement.classList.add('reshaped');
    marks(b.partials);
    scale.setAttribute('aria-label', 'Partials: ' + b.partials.map((p) => `${p.name} ${Math.round(p.hz)} hertz`).join(', '));
    lastEnergy = -1;
  });
}
/** Each partial is a plan of the lip, bending in its own shape. */
export function frameScale() {
  if (ring.energy === 0 && lastEnergy === 0) return;
  lastEnergy = ring.energy;
  for (let k = 0; k < 5; k++) {
    let d = ''; const a = ring.now[k] * 5.2;
    for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2, r = 11 + a * Math.cos(M[k] * t); d += (i ? 'L' : 'M') + (Math.cos(t) * r).toFixed(2) + ' ' + (Math.sin(t) * r).toFixed(2); }
    rings[k].path.setAttribute('d', d + 'Z');
  }
}
export { relation, MODES };
