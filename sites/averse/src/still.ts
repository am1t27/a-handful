// No WebGL: the same road as CSS, canopies drawn flat, and two pictures taken from the 3D version.
import { CANOPIES } from './data';
import { drawCanopy } from './canopy2d';
export function noWebGL() {
  document.documentElement.classList.remove('early'); document.documentElement.classList.add('nogl');
  // crowd: section, x and y in per cent, size, colour
  const spots: [string, number, number, number, number][] = [['arrival', 34, 24, 1, 0], ['arrival', 82, 13, 1, 1], ['arrival', 70, 40, 1, 3], ['arrival', 60, 66, 1, 2], ['arrival', 2, 5, 1, 5], ['arrival', 30, 92, 1, 4], ['crossing', 78, 14, 1, 5], ['crossing', 7, 36, 1, 4], ['crossing', 60, 58, 1, 0], ['crossing', 90, 80, 1, 2], ['crossing', 26, 90, 1, 1], ['mending', 6, 4, 1, 3]];
  for (const [id, x, y, s, c] of spots) {
    const host = document.getElementById(id)!; let w = host.querySelector('.walkers'); if (!w) { w = document.createElement('div'); w.className = 'walkers'; w.setAttribute('aria-hidden', 'true'); host.prepend(w); }
    const cv = document.createElement('canvas'); cv.width = cv.height = 560; const k = `calc(clamp(130px, 20vw, 320px) * ${s})`; cv.style.cssText = `left:${x}%;top:${y}%;width:${k};height:${k}`; drawCanopy(cv.getContext('2d')!, 280, 280, 262, CANOPIES[c], x * .1); w.append(cv);
  }
  const pic = (src: string, alt: string) => { const i = new Image(); i.src = `./still/${src}.webp`; i.alt = alt; return i; };
  const u = pic('underside', 'An open umbrella tipped over: eight ribs, eight stretchers, a brass runner and a chestnut crook handle.'); u.className = 'underside'; document.querySelector('#making h2')!.after(u);
  document.getElementById('wreck')!.append(pic('blown', ''), pic('mended', ''));
  // the last road is dry: people with their umbrellas rolled, and the footer standing on the same stone
  const after = document.getElementById('after')!, folk = pic('after', ''), foot = document.querySelector('footer')!; folk.className = 'folk'; after.querySelector('h2')!.after(folk); foot.setAttribute('role', 'contentinfo'); after.append(foot);
  // wear the lettering down along the joints of the stone
  const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 900; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, 900, 900); const d = g.getImageData(0, 0, 900, 900), p = d.data; for (let i = 0; i < p.length; i += 4) { const h = (p[i + 2] / 255 - .30) / .24; p[i + 3] = Math.max(.12, Math.min(1, h)) * 240; } g.putImageData(d, 0, 0);
    document.documentElement.style.setProperty('--worn', `url(${c.toDataURL()})`); document.querySelectorAll<HTMLElement>('.paint').forEach((e) => { const r = e.getBoundingClientRect(); e.style.setProperty('--mx', -r.left + 'px'); e.style.setProperty('--my', -(r.top + scrollY) + 'px'); });
  }; im.src = './tex/fan-n.webp';
}
