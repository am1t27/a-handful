// Height maps for the cast iron: a manhole cover with the maker's mark, and a gutter grate.
// Red holds height, green holds the outline.
export function ironwork() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1536;
  const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1536);
  const lv = (h: number) => `rgb(${Math.round(h * 255)},255,0)`;
  const ring = (r: number, w: number, h: number) => { g.strokeStyle = lv(h); g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  g.save(); g.translate(512, 512);
  g.fillStyle = lv(.34); g.beginPath(); g.arc(0, 0, 505, 0, 7); g.fill();
  ring(488, 30, .8); ring(462, 14, .02); ring(436, 22, .78);
  // canopy mark: eight scalloped gores
  const A = Math.PI / 4, R = 292;
  for (let i = 0; i < 8; i++) {
    const a = i * A + A / 2 - Math.PI / 2, b = a + A, m = a + A / 2;
    g.beginPath(); g.moveTo(Math.cos(m) * 20, Math.sin(m) * 20); g.lineTo(Math.cos(a + .035) * R, Math.sin(a + .035) * R);
    g.quadraticCurveTo(Math.cos(m) * R * .86, Math.sin(m) * R * .86, Math.cos(b - .035) * R, Math.sin(b - .035) * R); g.closePath();
    g.fillStyle = lv(i % 2 ? .82 : .5); g.fill();
    if (i % 2 === 0) { g.save(); g.clip(); g.fillStyle = lv(.86); for (let y = 60; y < R; y += 34) for (let x = -4; x <= 4; x++) { const px = x * 34 + ((y / 34) % 2) * 17; g.beginPath(); g.arc(Math.cos(m) * y - Math.sin(m) * px, Math.sin(m) * y + Math.cos(m) * px, 8, 0, 7); g.fill(); } g.restore(); }
  }
  g.fillStyle = lv(.95); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
  // lettering round the rim
  g.font = '700 92px "Barlow Condensed"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = lv(.95);
  const word = (t: string, at: number) => { const step = .155; [...t].forEach((ch, i) => { const a = at + (i - (t.length - 1) / 2) * step; g.save(); g.rotate(a); g.translate(0, -363); g.fillText(ch, 0, 0); g.restore(); }); };
  word('AVERSE', 0); word('AVERSE', Math.PI);
  g.fillStyle = lv(.9); for (const s of [-1, 1]) for (let i = -6; i <= 6; i++) { g.save(); g.rotate(s * Math.PI / 2 + i * .1); g.fillRect(-9, -388, 18, 50); g.restore(); }
  g.fillStyle = lv(.0); for (const s of [0, Math.PI]) { g.save(); g.rotate(s + Math.PI / 8 * 0); g.beginPath(); g.roundRect(-13, -330, 26, 20, 10); g.fill(); g.restore(); }
  g.restore();
  // grate
  g.save(); g.translate(0, 1024); g.fillStyle = lv(.72); g.fillRect(8, 8, 1008, 496); g.fillStyle = lv(.4); g.fillRect(34, 34, 956, 444); g.fillStyle = lv(.78); g.fillRect(48, 48, 928, 416);
  g.fillStyle = lv(0); for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.roundRect(78 + i * 68, 76 + j * 190, 34, 170, 17); g.fill(); }
  g.restore();
  // soften edges so the slope reads as a bevel
  const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const k = d.getContext('2d')!; k.filter = 'blur(2px)'; k.drawImage(c, 0, 0);
  return d;
}
