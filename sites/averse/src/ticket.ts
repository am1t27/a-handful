import { CANOPIES, WOODS } from './data';
import { drawCanopy } from './canopy2d';
export type Claim = { canopy: number; wood: number; initials: string };
/** pictures of the 3D umbrella, when there is one to photograph */
export type Art = { canopy: (pal: number) => HTMLCanvasElement; stick: (wood: number) => HTMLCanvasElement } | null;
const INK = '#1a2128', PAPER = '#e8ebea';
export const claimNumber = (c: Claim) => { let h = 17 + c.canopy * 131 + c.wood * 37; for (const ch of c.initials) h = (h * 31 + ch.charCodeAt(0)) % 100003; return 100 + (h * 7919) % 900; };

export function drawTicket(cv: HTMLCanvasElement, c: Claim, art: Art = null) {
  const g = cv.getContext('2d')!, w = 900, h = 1500, cut = 1096; const can = CANOPIES[c.canopy], wood = WOODS[c.wood]; g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0); g.clearRect(0, 0, w, h);
  // card: cut corners, a punched eye, a perforation
  g.save(); g.beginPath(); g.moveTo(70, 0); g.lineTo(w - 70, 0); g.lineTo(w, 70); g.lineTo(w, h); g.lineTo(0, h); g.lineTo(0, 70); g.closePath();
  g.moveTo(w / 2 + 30, 74); g.arc(w / 2, 74, 30, 0, Math.PI * 2, true); for (const x of [0, w]) { g.moveTo(x + 22, cut); g.arc(x, cut, 22, 0, Math.PI * 2, true); } g.clip('evenodd');
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { g.fillStyle = `rgb(${r() < .5 ? '60 70 80' : '255 255 255'} / ${.02 + r() * .06})`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 1.4); }
  g.strokeStyle = 'rgb(26 33 40 / .28)'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, 74, 41, 0, 7); g.stroke();
  // the umbrella, from the only side the rain sees
  g.save(); g.beginPath(); g.rect(0, 0, w, cut); g.clip(); g.save(); g.shadowColor = 'rgb(20 28 36 / .42)'; g.shadowBlur = 34; g.shadowOffsetX = 20; g.shadowOffsetY = 26; if (art) g.drawImage(art.canopy(c.canopy), 570 - 450, 520 - 450, 900, 900); else { g.beginPath(); g.arc(570, 520, 330, 0, 7); g.fillStyle = '#8b949a'; g.fill(); } g.restore(); if (!art) drawCanopy(g, 570, 520, 392, can, .22); g.restore();
  const tall = (t: string, x: number, y: number, size: number, k: number, fill: string | CanvasGradient, align: CanvasTextAlign = 'left') => { g.save(); g.translate(x, y); g.scale(1, k); g.font = `700 ${size}px "Barlow Condensed"`; g.textAlign = align; g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); };
  const text = (t: string, x: number, y: number, size: number, wt = 400, align: CanvasTextAlign = 'left') => { g.font = `${wt} ${size}px Barlow`; g.textAlign = align; g.fillStyle = INK; g.fillText(t, x, y); };
  // a paper edge keeps the number legible over any cloth
  g.save(); g.translate(44, 1040); g.scale(1, 1.9); g.font = '700 300px "Barlow Condensed"'; g.lineJoin = 'round'; g.miterLimit = 2; g.strokeStyle = PAPER; g.lineWidth = 26; g.strokeText(String(claimNumber(c)), 0, 0); g.restore();
  tall(String(claimNumber(c)), 44, 1040, 300, 1.9, INK); tall('Averse', 46, 196, 96, 1.7, INK);
  text(can.name, w - 52, 1000, 40, 600, 'right'); text(`${wood.name} handle`, w - 52, 1046, 34, 400, 'right');
  g.setLineDash([3, 15]); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgb(26 33 40 / .5)'; g.beginPath(); g.moveTo(40, cut); g.lineTo(w - 40, cut); g.stroke(); g.setLineDash([]);
  // the half you keep: the stick you chose, with your initials on the collar
  const y = 1226, x0 = 0, x1 = 610, R = 74; const gr = g.createLinearGradient(0, y - 24, 0, y + 24); gr.addColorStop(0, wood.light); gr.addColorStop(.45, wood.light); gr.addColorStop(1, wood.dark);
  if (art) { g.save(); g.shadowColor = 'rgb(20 28 36 / .4)'; g.shadowBlur = 14; g.shadowOffsetX = 7; g.shadowOffsetY = 10; g.drawImage(art.stick(c.wood), 0, 1150, 760, 260); g.restore(); }
  else {
  g.lineCap = 'round'; g.lineWidth = 40; g.save(); g.shadowColor = 'rgb(20 28 36 / .35)'; g.shadowBlur = 14; g.shadowOffsetX = 7; g.shadowOffsetY = 10; g.strokeStyle = wood.dark; g.beginPath(); g.moveTo(x0 - 40, y); g.lineTo(x1, y); g.arc(x1, y + R, R, -Math.PI / 2, Math.PI / 2 + .1); g.stroke(); g.restore();
  g.strokeStyle = gr; g.lineWidth = 36; g.beginPath(); g.moveTo(x0 - 40, y - 1); g.lineTo(x1, y - 1); g.stroke(); g.strokeStyle = wood.light; g.beginPath(); g.arc(x1, y + R - 1, R + 1, -Math.PI / 2, Math.PI / 2 + .1); g.lineWidth = 30; g.stroke();
  if (c.wood === 2) { g.strokeStyle = wood.dark; g.globalAlpha = .7; g.lineWidth = 3; g.lineCap = 'butt'; for (let i = 0; i < 17; i++) { const x = 18 + i * 36 + ((i * 7) % 5); g.beginPath(); g.moveTo(x, y - 19); g.quadraticCurveTo(x + 7, y, x, y + 19); g.stroke(); } g.globalAlpha = 1; }
  else { g.globalAlpha = .28; g.strokeStyle = wood.dark; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const yy = y - 15 + i * 4; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(200, yy + (i % 3) * 3 - 3, 380, yy - (i % 2) * 5, x1, yy); g.arc(x1, y + R, y + R - yy, -Math.PI / 2, Math.PI / 2 + .06); g.stroke(); } g.globalAlpha = 1; }
  }
  const cg = g.createLinearGradient(0, y - 27, 0, y + 27); cg.addColorStop(0, '#f2dfae'); cg.addColorStop(.4, '#c9a24e'); cg.addColorStop(1, '#6d5119'); g.fillStyle = cg; g.fillRect(238, y - 26, 150, 52); if (c.initials) { g.font = '600 36px Barlow'; g.textAlign = 'center'; g.fillStyle = '#3a2a0a'; g.fillText(c.initials, 313, y + 13); }
  text('Keep this half. It will rain again.', 46, 1400, 36, 600); text('Averse, umbrella makers and menders', 46, 1446, 30);
  g.restore();
}
export async function download(cv: HTMLCanvasElement, c: Claim) { const b = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png')); if (!b) return false; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `averse-claim-ticket-${claimNumber(c)}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; }
