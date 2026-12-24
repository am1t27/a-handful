// The section drawing as a file that stands on its own: outline, dimensions in millimetres, note, weight, partials.
import { bell } from './store.ts';
import { verdict } from './acoustics.ts';
import { fillOutline, makeOutline, OUTER_START, RINGS, BAND } from './gl/outline.ts';
import { kg } from './panel.ts';
import { mm } from './drawing.ts';
import gothic from '@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2?url';
import gothicExt from '@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-ext-wght-normal.woff2?url';
import text from '@fontsource/grenze/files/grenze-latin-400-normal.woff2?url';

const b64 = async (u: string) => { const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export async function drawingSvg(): Promise<string> {
  const p = bell.profile, o = makeOutline(); fillOutline(p, o);
  const W = 1000, H = 1414, S = Math.min(720 / (p.radius * 2), 800 / p.height), ax = 500, base = 680 + (p.height * S) / 2, n = (v: number) => v.toFixed(1);
  const X = (x: number) => ax + x * S, Y = (y: number) => base - y * S;
  const line = (a: number, b: number, s: number) => { let d = ''; for (let i = a; i < b; i++) d += (i === a ? 'M' : 'L') + n(X(s * o.r[i])) + ' ' + n(Y(o.y[i])); return d; };
  const arr = (x: number, y: number, dx: number, dy: number) => `M${n(x)} ${n(y)}l${n(dx * 9 + dy * 3)} ${n(dy * 9 + dx * 3)}M${n(x)} ${n(y)}l${n(dx * 9 - dy * 3)} ${n(dy * 9 - dx * 3)}`;
  const across = (y: number, r: number, label: string, at: number) => `<path d="M${n(X(-r))} ${n(Y(y))}V${n(at + 6)}M${n(X(r))} ${n(Y(y))}V${n(at + 6)}M${n(X(-r))} ${n(at)}H${n(X(r))}${arr(X(-r), at, 1, 0)}${arr(X(r), at, -1, 0)}"/><text x="${ax + 14}" y="${n(at - 7)}">${label}</text>`;
  const hx = X(-p.radius) - 46, wy = p.shoulderY * 0.64, sy = p.shoulderY;
  let faces = ''; try { faces = `@font-face{font-family:GG;src:url(data:font/woff2;base64,${await b64(gothic)})}@font-face{font-family:GT;src:url(data:font/woff2;base64,${await b64(text)})}`; if (/[^\u0000-\u00ff]/.test(bell.text)) faces += `@font-face{font-family:GG;unicode-range:U+0100-02FF,U+1E00-1EFF;src:url(data:font/woff2;base64,${await b64(gothicExt)})}`; } catch { /* the drawing still reads in a system face */ }
  const outer = line(OUTER_START - 9, RINGS, -1), right = line(OUTER_START - 9, RINGS, 1);
  const wires = [...new Set([0.135, 0.53, 0.574, 0.775, 0.8, 0.93, 0.953])].map((u) => { const y = u * p.shoulderY, r = p.outerAt(y); return `M${ax} ${n(Y(y))}H${n(X(r))}`; }).join('');
  // The words are measured, not guessed: on the bell they never pass the outline, and the full line is set again below, large enough to cut from.
  const band = (p.shoulderY * (BAND[0] + BAND[1])) / 2, pen = document.createElement('canvas').getContext('2d')!; pen.font = '400 100px "Grenze Gotisch Variable"';
  const wide = Math.max(1, pen.measureText(bell.text).width) / 100, half = p.outerAt(band) * S - 26, cast = Math.min(p.shoulderY * (BAND[1] - BAND[0]) * S * 0.78, half / wide), full = Math.min(44, 800 / wide);
  const words = !bell.text ? '' : (cast >= 9 ? `<text class="g" x="${ax + 12}" y="${n(Y(band) + cast * 0.3)}" style="font-size:${n(cast)}px">${esc(bell.text)}</text>` : '') + `<text class="g" x="90" y="1236" style="font-size:${n(full)}px">${esc(bell.text)}</text>`;
  const rows = bell.partials.map((q, i) => `<text x="${90 + i * 168}" y="1296">${q.name[0].toUpperCase() + q.name.slice(1)}</text><text x="${90 + i * 168}" y="1320">${q.hz.toFixed(1)} Hz</text><text class="s" x="${90 + i * 168}" y="1342">${Math.abs(q.cents) < 0.5 ? 'true' : `${Math.abs(Math.round(q.cents))} cents ${q.cents > 0 ? 'sharp' : 'flat'}`}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="210mm" height="297mm"><title>${esc(bell.text || 'A bell')}, section drawing</title>
<style>${faces}text{font:400 17px GT,Georgia,serif;fill:#0d3a36}.g{font-family:GG,serif}.s{fill:#2c5a53}path{fill:none;stroke:#0d3a36;stroke-width:1}.e{stroke-width:2.4}.w{fill:url(#h);stroke:none}</style>
<defs><pattern id="h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V8" opacity=".7"/></pattern></defs>
<rect width="${W}" height="${H}" fill="#cfe2d7"/>
<text x="88" y="132" style="font-size:84px">${esc(bell.note.name)}</text>
<text x="90" y="166">${Math.round(bell.strike)} Hz, ${kg(bell.weight)} of bronze. ${verdict(bell.partials)}.</text>
<path class="w" d="${line(0, RINGS, -1)}Z"/><path class="e" d="${outer}"/><path d="${line(0, OUTER_START - 8, -1)}"/><path class="e" d="${right}"/><path d="${wires}" opacity=".6"/><path d="M${ax} ${n(Y(0))}H${n(X(p.radius))}"/>
<path d="M${ax} ${n(Y(p.height) - 34)}V${base + 110}" stroke-dasharray="26 5 4 5"/>${words}
${across(0, p.radius, `${mm(p.radius * 2)} at the lip`, base + 46)}
<path d="M${n(X(-p.outerAt(wy)))} ${n(Y(wy))}H${n(X(p.outerAt(wy)))}${arr(X(-p.outerAt(wy)), Y(wy), 1, 0)}${arr(X(p.outerAt(wy)), Y(wy), -1, 0)}"/><text x="${ax - 12}" y="${n(Y(wy) - 7)}" text-anchor="end">${mm(p.outerAt(wy) * 2)}</text>
<path d="M${n(X(-p.outerAt(sy)))} ${n(Y(sy))}H${n(X(p.outerAt(sy)))}"/><text x="${ax - 12}" y="${n(Y(sy) + 20)}" text-anchor="end">${mm(p.outerAt(sy) * 2)}</text>
<path d="M${n(hx - 6)} ${n(Y(0))}H${n(X(-p.radius) - 6)}M${n(hx - 6)} ${n(Y(p.height))}H${ax}M${n(hx)} ${n(Y(0))}V${n(Y(p.height))}${arr(hx, Y(0), 0, -1)}${arr(hx, Y(p.height), 0, 1)}"/><text transform="translate(${n(hx - 9)} ${n(Y(p.height / 2))}) rotate(-90)" text-anchor="middle">${mm(p.height)}</text>
<text x="${n(X(-p.innerAt(p.bowY)) + 12)}" y="${n(Y(p.bowY) + 5)}">${mm(p.bowThickness)} thick</text>
<path d="M90 1262H910"/>${rows}
<text class="g" x="90" y="1384" style="font-size:22px">Hum &amp; Tierce</text><text class="s" x="910" y="1384" text-anchor="end">Pitch and weight worked out from the outline, not measured</text>
</svg>`;
}
